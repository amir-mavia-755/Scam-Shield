
RISK_WEIGHTS = {
    "urgent_language": 20,
    "sensitive_information": 30,
    "financial_threats": 25,
    "impersonation": 30,
    "ip_address": 30,
    "url_shortener": 15,
    "unencrypted_http": 10,
    "brand_impersonation": 30,
    "threats": 25,
    "prize_bait": 35,
    "job_bait": 35,
    "remote_access": 35,
    "callback_request": 15,
    "suspicious_tld": 15,
    "apk_download": 30,
}

def calculate_risk_score(detected_indicators):
    """
    Calculate a weighted risk score based on detected categories.
    """

    unique_categories = {
        indicator["category"]
        for indicator in detected_indicators
    }

    risk_score = sum(
        RISK_WEIGHTS.get(category, 0)
        for category in unique_categories
    )

    risk_score = min(risk_score, 100)

    return risk_score

def classify_risk_level(risk_score):
    """
    Classify the risk score as Low, Medium, or High.
    """

    if risk_score >= 50:
        return "High"

    elif risk_score >= 25:
        return "Medium"

    else:
        return "Low"

def assess_risk(detected_indicators):
    """
    Generate a complete risk assessment.
    """

    risk_score = calculate_risk_score(detected_indicators)

    risk_level = classify_risk_level(risk_score)

    return {
        "risk_score": risk_score,
        "risk_level": risk_level
    }
