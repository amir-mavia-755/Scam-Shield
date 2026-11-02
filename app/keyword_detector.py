
import re


def detect_suspicious_keywords(message):
    """
    Detect suspicious keywords in a message.

    Returns matched keywords and their categories.
    """

    if not isinstance(message, str):
        raise TypeError("Message must be a string.")

    suspicious_keywords = {
        "sensitive_information": [
            "otp",
            "password",
            "pin",
            "cvv",
            "one-time password",
        ],

        "urgency": [
            "urgent",
            "immediately",
        ],

        "threats": [
            "arrest",
            "blocked",
            "suspended",
        ],

        "financial_activity": [
            "transfer",
            "payment",
            "fine",
            "refund",
        ],

        "identity_verification": [
            "kyc",
            "verification",
        ],
    }

    detected_keywords = []
    message = message.lower()

    for category, keywords in suspicious_keywords.items():
        for keyword in keywords:

            pattern = r"\b" + re.escape(keyword) + r"\b"

            if re.search(pattern, message):
                detected_keywords.append({
                    "category": category,
                    "keyword": keyword
                })

    return detected_keywords
