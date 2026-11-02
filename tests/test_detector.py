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

    def test_urgent_message(self):
        result = analyze_message(
            "URGENT! Please act immediately!"
        )

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "Medium")

    def test_otp_request(self):
        result = analyze_message(
            "Please share your OTP."
        )

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "Medium")

    def test_multiple_categories(self):
        result = analyze_message(
            "Your account will be blocked! Share your OTP immediately."
        )

        self.assertEqual(result["risk_score"], 50)
        self.assertEqual(result["risk_level"], "Medium")
        self.assertEqual(len(result["detected_indicators"]), 3)

    def test_repeated_urgency(self):
        result = analyze_message(
            "URGENT! URGENT! URGENT! Please act immediately!"
        )

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "Medium")

    def test_invalid_input(self):
        with self.assertRaises(TypeError):
            analyze_message(123)


if __name__ == "__main__":
    unittest.main()