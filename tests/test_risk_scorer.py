
import unittest

from app.risk_scorer import (
    calculate_risk_score,
    classify_risk_level,
    assess_risk
)
class TestRiskScorer(unittest.TestCase):
    def test_low_risk_classification(self):
        self.assertEqual(classify_risk_level(20), "Low")

    def test_medium_risk_classification(self):
        self.assertEqual(classify_risk_level(30), "Medium")

    def test_high_risk_classification(self):
        self.assertEqual(classify_risk_level(75), "High")

    def test_urgent_language_weight(self):
        indicators = [
            {"category": "urgent_language"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 20)

    def test_sensitive_information_weight(self):
        indicators = [
            {"category": "sensitive_information"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 30)
    def test_financial_threats_weight(self):
        indicators = [
            {"category": "financial_threats"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 25)
    def test_impersonation_weight(self):
        indicators = [
            {"category": "impersonation"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 30)
    def test_duplicate_category(self):
        indicators = [
            {"category": "urgent_language"},
            {"category": "urgent_language"},
            {"category": "urgent_language"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 20)
    def test_maximum_score_limit(self):
        indicators = [
            {"category": "urgent_language"},
            {"category": "sensitive_information"},
            {"category": "financial_threats"},
            {"category": "impersonation"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 100)
    def test_unknown_category(self):
        indicators = [
            {"category": "unknown_category"}
        ]

        result = calculate_risk_score(indicators)

        self.assertEqual(result, 0)
    def test_complete_risk_assessment(self):
        indicators = [
            {"category": "urgent_language"},
            {"category": "sensitive_information"},
            {"category": "financial_threats"}
        ]

        result = assess_risk(indicators)

        self.assertEqual(result["risk_score"], 75)
        self.assertEqual(result["risk_level"], "High")


if __name__ == "__main__":
    unittest.main()
