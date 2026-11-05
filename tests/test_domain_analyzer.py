from app.domain_analyzer import extract_registered_domain
import unittest

class TestExtractRegisteredDomain(unittest.TestCase):

    def test_extract_registered_domain_valid(self):
        hostname = "login.paypal.com"
        result = extract_registered_domain(hostname)
        self.assertEqual(result, "paypal.com")

    def test_extract_registered_domain_uppercase(self):
        hostname = "AMAZON.COM"
        result = extract_registered_domain(hostname)
        self.assertEqual(result, "amazon.com")

    def test_singlelevel_hostname(self):
        hostname = "localhost"
        result = extract_registered_domain(hostname)
        self.assertIsNone(result)
    def test_empty_hostname(self):
        hostname = ""
        result = extract_registered_domain(hostname)
        self.assertIsNone(result)
    def test_none_hostname(self):
        hostname = None
        result = extract_registered_domain(hostname)
        self.assertIsNone(result)