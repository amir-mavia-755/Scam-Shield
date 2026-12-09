import io
import unittest
import zipfile

from app.app import app


class TestScamShieldIntegration(unittest.TestCase):

    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_awareness_centre_sections_present_on_homepage(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        html = response.get_data(as_text=True)

        expected_topics = [
            "Cyber Safety Awareness Centre",
            "Introduction to Cybersecurity",
            "Phishing Scams",
            "Digital Arrest Scams",
            "Malicious Applications (APKs)",
            "Banking &amp; OTP Safety",
            "Cybercrime Reporting",
            "1930",
            "cybercrime.gov.in",
            "sancharsaathi.gov.in",
        ]
        for topic in expected_topics:
            self.assertIn(topic, html)

    def test_end_to_end_message_workflow(self):
        response = self.client.post(
            "/analyze-message",
            json={
                "message": (
                    "URGENT! Police officer notice: your account will be blocked. "
                    "Share your OTP and pay the fine at https://paypal.com.example.net/verify"
                )
            },
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["overall_risk_score"], 100)
        self.assertEqual(data["overall_risk_level"], "High")
        self.assertEqual(data["extracted_urls"], ["https://paypal.com.example.net/verify"])
        self.assertEqual(len(data["url_analysis"]), 1)
        self.assertEqual(data["url_analysis"][0]["risk_score"], 30)

    def test_end_to_end_url_workflow_multiple_cases(self):
        safe_resp = self.client.post("/analyze-url", json={"url": "https://example.com"})
        self.assertEqual(safe_resp.status_code, 200)
        self.assertEqual(safe_resp.get_json()["risk_level"], "Low")

        risky_resp = self.client.post("/analyze-url", json={"url": "http://192.0.2.10/login"})
        self.assertEqual(risky_resp.status_code, 200)
        risky_data = risky_resp.get_json()
        self.assertEqual(risky_data["risk_score"], 40)
        self.assertEqual(risky_data["risk_level"], "Medium")

    def test_error_handling_invalid_inputs_and_types(self):
        # Missing field / empty JSON
        r1 = self.client.post("/analyze-message", json={})
        self.assertEqual(r1.status_code, 400)

        # Incorrect input type
        r2 = self.client.post("/analyze-message", json={"message": 12345})
        self.assertEqual(r2.status_code, 400)

        r3 = self.client.post("/analyze-url", json={"url": 12345})
        self.assertEqual(r3.status_code, 400)

        # Malformed JSON body
        r4 = self.client.post("/analyze-message", data="not-json", content_type="application/json")
        self.assertEqual(r4.status_code, 400)

        # Excessive URL length
        r5 = self.client.post("/analyze-url", json={"url": "https://example.com/" + ("a" * 2050)})
        self.assertEqual(r5.status_code, 400)

        # Space inside URL
        r6 = self.client.post("/analyze-url", json={"url": "https://example .com"})
        self.assertEqual(r6.status_code, 400)

        # Unknown route returns 404
        r7 = self.client.get("/nonexistent-endpoint")
        self.assertEqual(r7.status_code, 404)

    def test_repeated_message_submissions_are_stateless(self):
        payload = {"message": "Please share your OTP."}
        first = self.client.post("/analyze-message", json=payload).get_json()
        second = self.client.post("/analyze-message", json=payload).get_json()
        self.assertEqual(first, second)

    def test_apk_route_rejects_missing_manifest_and_dex(self):
        no_manifest = io.BytesIO()
        with zipfile.ZipFile(no_manifest, "w") as zf:
            zf.writestr("classes.dex", b"dex")
        no_manifest.seek(0)
        r1 = self.client.post(
            "/analyze-apk",
            data={"file": (no_manifest, "no_manifest.apk")},
            content_type="multipart/form-data",
        )
        self.assertEqual(r1.status_code, 400)
        self.assertFalse(r1.get_json()["success"])

        no_dex = io.BytesIO()
        with zipfile.ZipFile(no_dex, "w") as zf:
            zf.writestr("AndroidManifest.xml", b"manifest")
        no_dex.seek(0)
        r2 = self.client.post(
            "/analyze-apk",
            data={"file": (no_dex, "no_dex.apk")},
            content_type="multipart/form-data",
        )
        self.assertEqual(r2.status_code, 400)
        self.assertFalse(r2.get_json()["success"])


if __name__ == "__main__":
    unittest.main()
