import re

from app.risk_scorer import assess_risk


# Exact phrases, matched as whole words (case is ignored).
SUSPICIOUS_PHRASES = {
    "urgent_language": [
        "act immediately",
        "urgent",
        "immediately",
        "account will be blocked",
        "account will be suspended",
        "last chance",
        "tonight",
        "expires today",
        "final notice",
        "final reminder",
        # Hinglish
        "turant",
        "aaj raat",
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
        "upi pin",
        "atm pin",
        "net banking password",
        "login details",
    ],
    "financial_threats": [
        "pay immediately",
        "send money now",
        "pay the fine",
        "registration fee",
        "claim your prize",
        "processing fee",
        "security deposit",
        "pay a small fee",
        "to receive the amount",
        "to receive money",
    ],
    "impersonation": [
        "police officer",
        "digital arrest",
        "your account has been suspended",
        "your kyc has expired",
        "update your kyc",
        "electricity officer",
        "electricity department",
        "electricity board",
        "bijli officer",
        "bijli vibhag",
        "cyber crime",
        "cyber cell",
        "customs officer",
        "customs department",
        "income tax department",
        "income tax refund",
        "trai",
        "cbi",
        "narcotics",
        "rbi officer",
    ],
    "threats": [
        "legal action",
        "arrest warrant",
        "fir has been registered",
        "case has been registered",
        "illegal drugs",
        # Hinglish
        "kat diya jayega",
        "band ho jayega",
        "band kar diya jayega",
    ],
    "prize_bait": [
        "you have won",
        "lucky draw",
        "lottery winner",
        "lottery prize",
        "won a lottery",
        "kbc lottery",
        "cash prize",
        "prize money",
        "jackpot",
        "lucky winner",
    ],
    "job_bait": [
        "work from home job",
        "part time job offer",
        "telegram task",
        "prepaid task",
    ],
    "remote_access": [
        "anydesk",
        "teamviewer",
        "quicksupport",
        "quick support app",
        "rustdesk",
        "screen share",
        "screen sharing",
    ],
    "callback_request": [
        "press 1",
        "contact on telegram",
        "contact us on telegram",
        "whatsapp us",
    ],
}

PHONE = r"(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}"

# Looser patterns for the many ways the same scam gets written.
SUSPICIOUS_PATTERNS = {
    "urgent_language": [
        r"\b(?:with)?in (?:the next )?\d+ (?:hours?|hrs?|minutes?|mins?)\b",
    ],
    "sensitive_information": [
        r"\b(?:verify|update|share|send|enter|submit|confirm|provide)\s+(?:your\s+|the\s+)?"
        r"(?:pan(?: card)?|aadhaa?r(?: card)?|bank account(?: details)?|account details|"
        r"payment details|card number|debit card|credit card|net ?banking|otp|cvv|pin|password)\b",
    ],
    "financial_threats": [
        r"\b(?:pin|scan(?: the)? qr(?: code)?|approve the request)\b.{0,30}\bto (?:receive|get|claim)\b",
    ],
    "impersonation": [
        r"\b(?:update|complete|verify|re-?verify|pending|expired?)\s+(?:your\s+|the\s+)?(?:e-?)?kyc\b",
        r"\b(?:e-?)?kyc\b.{0,30}\b(?:expired?|pending|incomplete|not updated|blocked|suspended)\b",
        r"\belectricity\b.{0,40}\b(?:pending|unpaid|overdue|not updated|not paid|disconnect\w*|cut off)\b",
        r"\b(?:i am|i'm|this is|calling) from (?:\w+ ){0,2}(?:customer care|customer support|helpdesk|"
        r"help desk|bank|police|customs|courier|fedex|dhl|blue dart|trai|telecom department)\b",
    ],
    "threats": [
        r"\bwill be (?:permanently )?(?:disconnected|deactivated|blocked|suspended|closed|terminated|"
        r"cancelled|canceled|cut off|cut|frozen|seized)\b",
        r"\b(?:parcel|package|courier|shipment)\b.{0,60}\b(?:seized|held by customs|illegal|drugs|contraband)\b",
    ],
    "prize_bait": [
        r"\bcongratulations?\b.{0,60}\b(?:won|winner|prize|reward|cashback|lottery)\b",
    ],
    "job_bait": [
        r"\bearn (?:up to )?(?:rs\.?|₹|inr)?\s?[\d,]+\s*(?:/-)?\s*(?:per day|daily|a day|per hour|weekly|per week)\b",
        r"\b(?:like|liking|rate|rating|review)\s+(?:youtube |yt |instagram |google )?"
        r"(?:videos?|posts?|hotels?|products?)\b.{0,60}\b(?:earn|income|paid|salary|rs\.?|₹)",
        r"\byou (?:have been|are) selected for (?:a |the )?(?:\w+ ){0,3}(?:job|post|position|vacancy)\b",
    ],
    "callback_request": [
        r"\b(?:call|contact|whatsapp|dial|ring|sampark)\b[^.\n]{0,40}?" + PHONE + r"\b",
        PHONE + r"\b[^.\n]{0,20}\bpar (?:call|sampark)\b",
    ],
}

# "Do not share your OTP" or "never share your PIN" is advice, not a scam.
NEGATION_BEFORE = re.compile(
    r"\b(?:do not|don't|dont|never|nobody will|no one will|will never)\s+(?:\w+\s+){0,2}$"
)


def _phrase_regex(phrase):
    return re.compile(r"(?<![a-z0-9])" + re.escape(phrase) + r"(?![a-z0-9])")


_COMPILED = [
    (category, phrase, _phrase_regex(phrase))
    for category, phrases in SUSPICIOUS_PHRASES.items()
    for phrase in phrases
] + [
    (category, None, re.compile(pattern))
    for category, patterns in SUSPICIOUS_PATTERNS.items()
    for pattern in patterns
]


def analyze_message(message):
    """
    Analyze a message for common scam indicators.

    Returns the detected indicators and a risk assessment.
    """

    if not isinstance(message, str):
        raise TypeError("Message must be a string.")

    message = re.sub(r"\s+", " ", message.lower())

    # Collect every match, then keep the longest where two overlap, so
    # "account will be blocked" is not counted again as "will be blocked".
    matches = []
    for category, phrase, regex in _COMPILED:
        for found in regex.finditer(message):
            before = message[max(0, found.start() - 30):found.start()]
            if NEGATION_BEFORE.search(before):
                continue
            text = phrase or found.group(0).strip()
            matches.append((found.start(), found.end(), category, text))

    matches.sort(key=lambda m: (m[0] - m[1], m[0]))
    kept = []
    for start, end, category, text in matches:
        if any(start < k_end and k_start < end for k_start, k_end, _, _ in kept):
            continue
        kept.append((start, end, category, text))
    kept.sort()

    detected_indicators = []
    seen = set()
    for _, _, category, text in kept:
        if (category, text) in seen:
            continue
        seen.add((category, text))
        detected_indicators.append({
            "category": category,
            "matched_phrase": text,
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
