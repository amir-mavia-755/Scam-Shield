import io
import unittest
from unittest.mock import patch

from app.app import app


class TestAppRoutes(unittest.TestCase):

    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_home_page_renders_redesign_sections(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.get_data(as_text=True)
        self.assertIn("Detect. Analyze.", html)
        self.assertIn("Message Checker", html)
        self.assertIn("URL Checker", html)
        self.assertIn("APK Checker", html)

    def test_analyze_message_rejects_empty_input(self):
        response = self.client.post("/analyze-message", json={"message": "   "})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_analyze_message_rejects_over_5000_chars(self):
        response = self.client.post("/analyze-message", json={"message": "a" * 5001})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_analyze_message_returns_combined_analysis(self):
        response = self.client.post(
            "/analyze-message",
            json={"message": "URGENT! Share your OTP at http://192.168.1.10/login"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertIn("overall_risk_score", data)
        self.assertIn("overall_risk_level", data)
        self.assertIn("combined_indicators", data)
        self.assertIn("extracted_urls", data)
        self.assertIn("url_analysis", data)

    def test_analyze_url_rejects_empty_input(self):
        response = self.client.post("/analyze-url", json={"url": ""})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_analyze_url_returns_assessment(self):
        response = self.client.post("/analyze-url", json={"url": "https://example.com"})
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["risk_level"], "Low")
        self.assertIn("risk_score", data)

    def test_analyze_apk_rejects_missing_file(self):
        response = self.client.post("/analyze-apk", data={}, content_type="multipart/form-data")
        self.assertEqual(response.status_code, 400)
        data = response.get_json()
        self.assertFalse(data["success"])

    def test_analyze_apk_rejects_non_apk_extension(self):
        response = self.client.post(
            "/analyze-apk",
            data={"file": (io.BytesIO(b"not an apk"), "notes.txt")},
            content_type="multipart/form-data",
        )
        self.assertEqual(response.status_code, 400)
        data = response.get_json()
        self.assertFalse(data["success"])

    @patch("app.app.analyze_apk")
    def test_analyze_apk_calls_detector_and_cleans_temp_file(self, mock_analyze):
        captured_paths = []

        def fake_analyze(path):
            captured_paths.append(path)
            return {
                "success": True,
                "metadata": {
                    "package_name": "com.example.demo",
                    "app_name": "Demo",
                    "version_name": "1.0",
                    "version_code": "1",
                    "permissions": [],
                },
                "suspicious_permissions": [],
                "combination_matches": [],
                "risk_score": 0,
                "risk_level": "Low",
            }

        mock_analyze.side_effect = fake_analyze
        response = self.client.post(
            "/analyze-apk",
            data={"file": (io.BytesIO(b"PK\x03\x04dummy"), "sample.apk")},
            content_type="multipart/form-data",
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertTrue(data["success"])
        self.assertEqual(len(captured_paths), 1)

        import os
        self.assertFalse(os.path.exists(captured_paths[0]))


if __name__ == "__main__":
    unittest.main()
