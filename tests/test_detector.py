import unittest

from app.detector import analyze_message


class TestMessageDetector(unittest.TestCase):

    def test_normal_message(self):
        result = analyze_message(
            "Hello, I hope you are having a good day."
        )

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")
        self.assertEqual(result["detected_indicators"], [])

    def test_legitimate_banking_alert(self):
        result = analyze_message(
            "Rs. 1,250.00 debited from A/c XX1234 via UPI. If not done by you, call your official bank helpline."
        )

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")
        self.assertEqual(result["detected_indicators"], [])

    def test_urgent_message(self):
        result = analyze_message(
            "URGENT! Please act immediately!"
        )

        self.assertEqual(result["risk_score"], 20)
        self.assertEqual(result["risk_level"], "Low")

    def test_otp_request(self):
        result = analyze_message(
            "Please share your OTP."
        )

        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "Medium")

    def test_threatening_digital_arrest_message(self):
        result = analyze_message(
            "This is a police officer. You are under digital arrest. Pay the fine immediately."
        )

        self.assertEqual(result["risk_score"], 75)
        self.assertEqual(result["risk_level"], "High")
        categories = {item["category"] for item in result["detected_indicators"]}
        self.assertEqual(categories, {"urgent_language", "financial_threats", "impersonation"})

    def test_fake_government_kyc_impersonation(self):
        result = analyze_message(
            "Urgent notice: Your account has been suspended. Update your KYC now."
        )

        self.assertEqual(result["risk_score"], 50)
        self.assertEqual(result["risk_level"], "High")
        phrases = {item["matched_phrase"] for item in result["detected_indicators"]}
        self.assertIn("your account has been suspended", phrases)
        self.assertIn("update your kyc", phrases)

    def test_multiple_categories(self):
        result = analyze_message(
            "Your account will be blocked! Share your OTP immediately."
        )

        self.assertEqual(result["risk_score"], 50)
        self.assertEqual(result["risk_level"], "High")
        self.assertEqual(len(result["detected_indicators"]), 3)

    def test_multiple_warning_signs_score_capped_at_100(self):
        result = analyze_message(
            "URGENT! Police officer alert: your account will be blocked. "
            "Share your OTP and pay the fine now."
        )

        self.assertEqual(result["risk_score"], 100)
        self.assertEqual(result["risk_level"], "High")

    def test_repeated_urgency(self):
        result = analyze_message(
            "URGENT! URGENT! URGENT! Please act immediately!"
        )

        self.assertEqual(result["risk_score"], 20)
        self.assertEqual(result["risk_level"], "Low")

    def test_empty_input_returns_low_risk(self):
        result = analyze_message("")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")
        self.assertEqual(result["detected_indicators"], [])

    def test_whitespace_only_input(self):
        result = analyze_message("   \t\n  ")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")
        self.assertEqual(result["detected_indicators"], [])

    def test_special_characters_and_unicode(self):
        result = analyze_message("Hello! 😊 Testing @#$%^&*() नमस्ते 123456")
        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "Low")

    def test_long_message(self):
        long_text = ("Normal safe conversation text. " * 150) + " Share your OTP."
        result = analyze_message(long_text)
        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "Medium")

    def test_invalid_input(self):
        with self.assertRaises(TypeError):
            analyze_message(123)


if __name__ == "__main__":
    unittest.main()
