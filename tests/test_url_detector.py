
import unittest

from app.url_detector import analyze_url


class TestURLDetector(unittest.TestCase):

    def test_normal_https_url(self):
        result = analyze_url("https://google.com")
        self.assertEqual(result["detected_indicators"], [])

    def test_ip_address_detection(self):
        result = analyze_url("http://192.168.1.10/login")
        self.assertIn(
            {
                "category": "ip_address",
                "matched_value": "192.168.1.10"
            },
            result["detected_indicators"]
        )

    def test_url_shortener_detection(self):
        result = analyze_url("https://bit.ly/example")
        self.assertIn(
            {
                "category": "url_shortener",
                "matched_value": "bit.ly"
            },
            result["detected_indicators"]
        )

    def test_http_detection(self):
        result = analyze_url("http://example.com/login")
        self.assertIn(
            {
                "category": "unencrypted_http",
                "matched_value": "http"
            },
            result["detected_indicators"]
        )

    def test_misleading_brand_domain(self):
        result = analyze_url(
            "https://paypal.com.example.net/login"
        )
        self.assertIn(
            {
                "category": "brand_impersonation",
                "matched_value": "paypal"
            },
            result["detected_indicators"]
        )

    def test_legitimate_brand_subdomain(self):
        result = analyze_url("https://login.paypal.com")
        self.assertNotIn(
            {
                "category": "brand_impersonation",
                "matched_value": "paypal"
            },
            result["detected_indicators"]
        )

    def test_unrelated_domain(self):
        result = analyze_url("https://notpaypal.com")
        self.assertEqual(result["detected_indicators"], [])

    def test_invalid_input(self):
        with self.assertRaises(TypeError):
            analyze_url(123)

    def test_empty_url(self):
        with self.assertRaises(ValueError):
            analyze_url("")
    def test_normal_url_has_zero_risk(self):
        result = analyze_url("https://google.com")

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_ip_address_and_http_risk_score(self):
        result = analyze_url("http://192.168.1.10/login")

        self.assertEqual(result["risk_score"], 40)
        self.assertEqual(result["risk_level"], "Medium")

    def test_brand_impersonation_risk_score(self):
        result = analyze_url(
            "https://paypal.com.example.net/login"
        )

        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "Medium")


if __name__ == "__main__":
    unittest.main()
