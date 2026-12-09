import unittest

from app.url_detector import analyze_url
from app.url_extractor import extract_urls


class TestURLAnalyzer(unittest.TestCase):

    def test_valid_https_structure(self):
        result = analyze_url("https://example.com/account/overview")
        self.assertEqual(result["url"], "https://example.com/account/overview")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")
        self.assertEqual(result["detected_indicators"], [])

    def test_url_without_scheme_defaults_to_https(self):
        result = analyze_url("example.com/support")
        self.assertEqual(result["url"], "https://example.com/support")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_http_single_indicator_stays_low_risk(self):
        # One suspicious characteristic (HTTP alone) does not prove malice
        result = analyze_url("http://example.com/info")
        self.assertEqual(result["risk_score"], 10)
        self.assertEqual(result["risk_level"], "Low")
        self.assertIn(
            {"category": "unencrypted_http", "matched_value": "http"},
            result["detected_indicators"],
        )

    def test_ip_based_url_https_vs_http(self):
        https_ip = analyze_url("https://192.0.2.10/login")
        self.assertEqual(https_ip["risk_score"], 30)
        self.assertEqual(https_ip["risk_level"], "Medium")

        http_ip = analyze_url("http://192.0.2.10/login")
        self.assertEqual(http_ip["risk_score"], 40)
        self.assertEqual(http_ip["risk_level"], "Medium")

    def test_misleading_brand_subdomain(self):
        result = analyze_url("https://paypal.com.example.net/login")
        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "Medium")
        self.assertIn(
            {"category": "brand_impersonation", "matched_value": "paypal"},
            result["detected_indicators"],
        )

    def test_official_brand_subdomain_not_flagged(self):
        result = analyze_url("https://accounts.google.com")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["detected_indicators"], [])

    def test_misspelled_domain_pattern_current_rule_behavior(self):
        # Current rule-based detector checks exact brand words, not typosquatting
        result = analyze_url("https://paypa1-secure.example.com/login")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_unusual_structures_and_shorteners(self):
        short_url = analyze_url("https://tinyurl.com/demo-path")
        self.assertEqual(short_url["risk_score"], 15)
        self.assertEqual(short_url["risk_level"], "Low")

        deep_subdomains = analyze_url("https://login.verify.account.security.example.com/auth")
        self.assertEqual(deep_subdomains["risk_score"], 0)
        self.assertEqual(deep_subdomains["risk_level"], "Low")

    def test_special_characters_in_query(self):
        result = analyze_url("https://example.com/search?q=safe+test&lang=en-IN")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_long_url_still_parsed_by_detector(self):
        long_url = "https://example.com/" + ("a" * 2100)
        result = analyze_url(long_url)
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_empty_and_whitespace_urls_raise_value_error(self):
        for bad in ("", "   \t  "):
            with self.assertRaises(ValueError):
                analyze_url(bad)

    def test_invalid_scheme_and_non_string_urls(self):
        with self.assertRaises(ValueError):
            analyze_url("ftp://example.com/file")
        with self.assertRaises(ValueError):
            analyze_url("https://[::1")
        with self.assertRaises(TypeError):
            analyze_url(None)

    def test_extract_urls_strips_trailing_punctuation(self):
        urls = extract_urls("Visit https://example.com/help, or http://bit.ly/demo!")
        self.assertEqual(urls, ["https://example.com/help", "http://bit.ly/demo"])


if __name__ == "__main__":
    unittest.main()
