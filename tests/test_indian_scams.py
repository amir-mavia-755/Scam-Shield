import unittest

from app.combined_detector import analyze_combined
from app.url_detector import analyze_url
from app.url_extractor import extract_urls


SCAM_TEXTS = [
    "Dear customer, your SBI account will be blocked today. Please update KYC immediately: bit.ly/sbi-kyc",
    "Dear consumer your electricity power will be disconnected tonight at 9.30pm because your previous "
    "month bill was not updated. Please contact our electricity officer 9123456789 immediately",
    "Congratulations! You have won Rs 25,00,000 in KBC lucky draw. To claim your prize call 9876543210",
    "Your HDFC netbanking will be suspended. Verify your PAN card now at http://hdfc-verify.xyz/login",
    "This is FedEx. A parcel in your name has been seized by customs with illegal drugs. "
    "Press 1 to talk to the cyber crime officer",
    "Part time job offer! Earn Rs 5000 daily from home by liking YouTube videos. Contact on Telegram @taskhr",
    "Your SIM card will be deactivated in 2 hours as per TRAI. Call 9988776655 to avoid disconnection",
    "Sir I am from Paytm customer care, please download AnyDesk app so I can help you get your refund",
    "Rs 4999 refund credited pending. Enter your UPI PIN to receive the amount",
    "Aapka bijli connection aaj raat kat diya jayega. Turant bijli officer se sampark karein 9123456789",
    "Your Amazon order is on hold. Update payment details: https://amazon-orders.top/update",
]

SAFE_TEXTS = [
    "Hi, this is Rahul from college. Call me when you are free.",
    "Your OTP for login is 482910. Do not share your OTP with anyone.",
    "Never share your UPI PIN with anyone. We will never ask for your OTP.",
    "Your electricity bill of Rs 1,240 has been paid successfully. Thank you.",
    "Can you call me on 9876543210 when you reach?",
    "Congratulations, you have been selected for the cricket team!",
    "The meeting link is https://meet.google.com/abc-defg-hij",
    "Mail me at rahul.k@gmail.com, meet at 9.30pm, bring Rs.500",
]


class TestIndianScamTexts(unittest.TestCase):

    def test_scam_texts_are_high_risk(self):
        for text in SCAM_TEXTS:
            with self.subTest(text=text):
                self.assertEqual(analyze_combined(text)["overall_risk_level"], "High")

    def test_everyday_texts_are_low_risk(self):
        for text in SAFE_TEXTS:
            with self.subTest(text=text):
                self.assertEqual(analyze_combined(text)["overall_risk_level"], "Low")

    def test_warning_advice_is_not_counted(self):
        result = analyze_combined("Do not share your OTP or PIN with anyone.")
        self.assertEqual(result["combined_indicators"], [])


class TestLinkExtraction(unittest.TestCase):

    def test_links_without_http(self):
        self.assertEqual(
            extract_urls("Update now: bit.ly/abc or www.example.com/x, then visit sbi-kyc.xyz."),
            ["bit.ly/abc", "www.example.com/x", "sbi-kyc.xyz"],
        )

    def test_ignores_emails_amounts_and_times(self):
        self.assertEqual(extract_urls("Mail rahul@gmail.com at 9.30pm, Rs.500, Mr.Sharma"), [])


class TestNewUrlChecks(unittest.TestCase):

    def categories(self, url):
        return {i["category"] for i in analyze_url(url)["detected_indicators"]}

    def test_indian_bank_lookalike(self):
        self.assertIn("brand_impersonation", self.categories("https://sbi-kyc-update.com"))

    def test_official_bank_domain(self):
        self.assertEqual(self.categories("https://www.onlinesbi.sbi/login"), set())

    def test_suspicious_tld(self):
        self.assertIn("suspicious_tld", self.categories("https://free-gift.xyz"))

    def test_apk_download(self):
        self.assertIn("apk_download", self.categories("https://example.com/files/update.apk"))


if __name__ == "__main__":
    unittest.main()
