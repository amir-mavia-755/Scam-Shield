import unittest

from app.url_analyzer import analyze_url


class TestURLAnalyzer(unittest.TestCase):

    def test_normal_https_url(self):
        result = analyze_url("https://google.com")

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_ip_address_url(self):
        result = analyze_url("http://192.168.1.10/login")

        self.assertEqual(result["risk_score"], 40)
        self.assertEqual(result["risk_level"], "Medium")

    def test_suspicious_domain_spelling(self):
        result = analyze_url("https://amaz0n.com")

        self.assertEqual(result["risk_score"], 20)
        self.assertEqual(result["risk_level"], "Medium")

    def test_http_url(self):
        result = analyze_url("http://example.com")

        self.assertEqual(result["risk_score"], 20)
        self.assertEqual(result["risk_level"], "Medium")

    def test_excessive_subdomains(self):
        result = analyze_url(
            "https://google.com.security.check.example.org"
        )

        self.assertIn(
            "Excessive subdomains detected",
            result["detected_indicators"]
        )

    def test_invalid_url(self):
        result = analyze_url("")

        self.assertEqual(result["risk_level"], "Invalid")
        self.assertEqual(result["risk_score"], 0)


if __name__ == "__main__":
    unittest.main()