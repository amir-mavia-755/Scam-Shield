from app.risk_scorer import assess_risk
def analyze_message(message):
    """
    Analyze a message for common scam indicators.

    Returns the detected indicators and a risk assessment.
    """

    if not isinstance(message, str):
        raise TypeError("Message must be a string.")

    message = message.lower()

    suspicious_patterns = {
        "urgent_language": [
            "act immediately",
            "urgent",
            "immediately",
            "account will be blocked",
            "account will be suspended",
            "last chance",
        ],
        "sensitive_information": [
            "share your otp",
            "send your otp",
            "share your password",
            "enter your password",
            "send your password",
            "bank details",
            "card details",
            "share your pin",
            "enter your pin",
            "share your cvv",
        ],
        "financial_threats": [
            "pay immediately",
            "send money now",
            "pay the fine",
            "registration fee",
            "claim your prize",
        ],
        "impersonation": [
            "police officer",
            "digital arrest",
            "your account has been suspended",
            "your kyc has expired",
            "update your kyc",
        ],
    }

    detected_indicators = []

    for category, phrases in suspicious_patterns.items():
        for phrase in phrases:
            if phrase in message:
                detected_indicators.append({
                    "category": category,
                    "matched_phrase": phrase,
                })

    risk_assessment = assess_risk(detected_indicators)

    risk_score = risk_assessment["risk_score"]
    risk_level = risk_assessment["risk_level"]

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "detected_indicators": detected_indicators,
        "message": (
            "Potential scam indicators detected."
            if detected_indicators
            else "No known scam indicators detected."
        ),
    }