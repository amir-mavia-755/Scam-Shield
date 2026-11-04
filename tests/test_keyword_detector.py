
import unittest

from app.keyword_detector import detect_suspicious_keywords


class TestKeywordDetector(unittest.TestCase):

    def test_normal_message(self):
        result = detect_suspicious_keywords(
            "Hello, how are you today?"
        )

        self.assertEqual(result, [])

    def test_otp_detection(self):
        result = detect_suspicious_keywords(
            "Please share your OTP."
        )

        self.assertIn(
            {"category": "sensitive_information", "keyword": "otp"},
            result
        )

    def test_urgency_detection(self):
        result = detect_suspicious_keywords(
            "Respond immediately!"
        )

        self.assertIn(
            {"category": "urgency", "keyword": "immediately"},
            result
        )

    def test_multiple_keywords(self):
        result = detect_suspicious_keywords(
            "Your KYC has expired. Share your OTP immediately."
        )

        self.assertEqual(len(result), 3)

    def test_case_insensitive(self):
        result = detect_suspicious_keywords(
            "URGENT! SHARE YOUR OTP!"
        )

        self.assertEqual(len(result), 2)

    def test_word_boundary(self):
        result = detect_suspicious_keywords(
            "The word arresting is used in this sentence."
        )

        self.assertNotIn(
            {"category": "threats", "keyword": "arrest"},
            result
        )
        
    def test_financial_activity_detection(self):
        result = detect_suspicious_keywords(
            "Transfer the payment to claim your refund."
        )

        self.assertIn(
            {"category": "financial_activity", "keyword": "transfer"},
            result
        )

        self.assertIn(
            {"category": "financial_activity", "keyword": "payment"},
            result
        )

        self.assertIn(
            {"category": "financial_activity", "keyword": "refund"},
            result
        )

    def test_identity_verification_detection(self):
        result = detect_suspicious_keywords(
            "Complete your KYC verification."
        )

        self.assertIn(
            {"category": "identity_verification", "keyword": "kyc"},
            result
        )

        self.assertIn(
            {"category": "identity_verification", "keyword": "verification"},
            result
        )
        
    def test_overlapping_keyword_detection(self):
        result = detect_suspicious_keywords(
            "Share your one-time password."
        )

        self.assertIn(
            {
                "category": "sensitive_information",
                "keyword": "one-time password"
            },
            result
        )

        self.assertNotIn(
            {
                "category": "sensitive_information",
                "keyword": "password"
            },
            result
        )



    def test_invalid_input(self):
        with self.assertRaises(TypeError):
            detect_suspicious_keywords(123)


if __name__ == "__main__":
    unittest.main()
