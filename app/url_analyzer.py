import re
import ipaddress
from urllib.parse import urlparse
def extract_hostname(url):
    """ Validate a URL and extract its hostname.
    """

    if not isinstance(url, str) or not url.strip():
        return None

    url = url.strip()

    # Add HTTPS if the URL has no scheme.
    if not re.match(r"^https?://", url, re.IGNORECASE):
        url = "https://" + url

    try:
        parsed_url = urlparse(url)

    # Only allow HTTP and HTTPS schemes.
        if parsed_url.scheme.lower() not in ("http", "https"):
            return None

        # Reject URLs without a hostname.
        hostname = parsed_url.hostname

        if not hostname:
            return None

        # Accessing port validates its numeric range.
        _ = parsed_url.port

        # Reject whitespace and invalid hostname characters.
        if any(char.isspace() for char in hostname):
            return None

        if any(char in hostname for char in "/?#@"):
            return None

        # Return hostname in lowercase.
        return hostname.lower()

    except ValueError:
        return None

def is_ip_address(hostname):
    """
    Check whether a hostname is an IPv4 or IPv6 address.
    """

    try:
        ipaddress.ip_address(hostname)
        return True

    except ValueError:
        return False
def has_suspicious_symbols(url):
    """
    Check for potentially suspicious URL symbols.
    """

    suspicious_symbols = ["@", "\\"]

    return any(symbol in url for symbol in suspicious_symbols)
def is_long_url(url):
    """
    Check whether a URL exceeds the configured length threshold.
    """

    return len(url) > 100
def has_excessive_subdomains(hostname):
    """
    Check whether a hostname contains an unusually large
    number of subdomain levels.
    """

    return hostname.count(".") > 3
def has_suspicious_domain_pattern(hostname):
    """
    Check whether a hostname contains known deceptive
    variations of popular brand names.
    """

    suspicious_domains = {
        "google": ["gooogle", "goog1e", "g00gle"],
        "microsoft": ["rnicrosoft", "micros0ft"],
        "amazon": ["amaz0n", "amazonn"],
        "paypal": ["paypa1", "paypall"],
        "facebook": ["faceb00k", "facebok"]
    }

    hostname = hostname.lower()

    for brand, variations in suspicious_domains.items():

        for variation in variations:

            if variation in hostname:
                return True

    return False

def uses_http(url):
    """
    Check whether a URL uses HTTP instead of HTTPS.
    """

    try:
        parsed_url = urlparse(url)
        return parsed_url.scheme.lower() == "http"

    except ValueError:
        return False
def analyze_url(url):
    """
    Analyze a URL and return its risk assessment.
    """

    hostname = extract_hostname(url)

    if hostname is None:
        return {
            "risk_score": 0,
            "risk_level": "Invalid",
            "detected_indicators": [],
            "message": "Invalid URL provided."
        }

    detected_indicators = []

    if is_ip_address(hostname):
        detected_indicators.append("IP address used as hostname")

    if has_suspicious_symbols(url):
        detected_indicators.append("Suspicious URL symbols detected")

    if is_long_url(url):
        detected_indicators.append("Unusually long URL")

    if has_excessive_subdomains(hostname):
        detected_indicators.append("Excessive subdomains detected")

    if has_suspicious_domain_pattern(hostname):
        detected_indicators.append("Potentially deceptive domain spelling")

    if uses_http(url):
        detected_indicators.append("URL uses unencrypted HTTP")

    risk_score = min(len(detected_indicators) * 20, 100)

    if risk_score >= 60:
        risk_level = "High"
    elif risk_score >= 20:
        risk_level = "Medium"
    else:
        risk_level = "Low"

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "detected_indicators": detected_indicators,
        "message": (
            "Potentially suspicious URL indicators detected."
            if detected_indicators
            else "No known suspicious URL indicators detected."
        )
    }