import re

def detect_suspicious_keywords(message):
    """
    Detect suspicious keywords in a message.

    Longer matching phrases take priority over
    shorter keywords contained within them.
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
        matched_keywords = []

        for keyword in keywords:
            pattern = r"\b" + re.escape(keyword) + r"\b"

            if re.search(pattern, message):
                matched_keywords.append(keyword)

        for keyword in matched_keywords:
            is_part_of_longer_phrase = any(
                len(other) > len(keyword)
                and re.search(
                    r"\b" + re.escape(keyword) + r"\b",
                    other
                )
                for other in matched_keywords
            )

            if not is_part_of_longer_phrase:
                detected_keywords.append({
                    "category": category,
                    "keyword": keyword
                })

    return detected_keywords
