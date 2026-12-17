
import re
import ipaddress
from urllib.parse import urlparse
from app.risk_scorer import assess_risk


def analyze_url(url):
    """
    Analyse a URL for common suspicious indicators.

    Returns detected indicators and a risk assessment.
    """

    if not isinstance(url, str):
        raise TypeError("URL must be a string.")

    url = url.strip()

    if not url:
        raise ValueError("URL cannot be empty.")

    # Add a scheme if the user has not provided one
    if "://" not in url:
        url = "https://" + url

    parsed_url = urlparse(url)

    if parsed_url.scheme not in ("http", "https") or not parsed_url.hostname:
        raise ValueError("Please enter a valid HTTP or HTTPS URL.")

    hostname = parsed_url.hostname.lower()

    detected_indicators = []

    # Check 1: IP address in hostname
    try:
        ipaddress.ip_address(hostname)
        detected_indicators.append({
            "category": "ip_address",
            "matched_value": hostname
        })
    except ValueError:
        pass

    # Check 2: Known URL shorteners
    shorteners = [
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "is.gd",
        "cutt.ly",
        "rb.gy",
        "shorturl.at",
        "tiny.cc",
        "goo.gl",
        "ow.ly",
        "s.id",
        "rebrand.ly",
        "bit.do",
        "t.ly",
        "v.gd",
        "short.gy",
        "lnkd.in",
    ]

    if hostname in shorteners:
        detected_indicators.append({
            "category": "url_shortener",
            "matched_value": hostname
        })

    # Check 3: Unencrypted HTTP
    if parsed_url.scheme == "http":
        detected_indicators.append({
            "category": "unencrypted_http",
            "matched_value": "http"
        })
    # Check 4: Possible brand impersonation
    known_brands = {
        "paypal": ("paypal.com",),
        "google": ("google.com",),
        "amazon": ("amazon.in", "amazon.com"),
        "flipkart": ("flipkart.com",),
        "paytm": ("paytm.com", "paytm.in"),
        "phonepe": ("phonepe.com",),
        "sbi": ("sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com"),
        "onlinesbi": ("onlinesbi.sbi", "onlinesbi.com"),
        "hdfc": ("hdfcbank.com", "hdfc.com", "hdfcbank.bank.in"),
        "hdfcbank": ("hdfcbank.com", "hdfcbank.bank.in"),
        "icici": ("icicibank.com", "icicibank.bank.in"),
        "icicibank": ("icicibank.com", "icicibank.bank.in"),
        "incometax": ("incometax.gov.in",),
        "indiapost": ("indiapost.gov.in",),
        "fedex": ("fedex.com",),
        "whatsapp": ("whatsapp.com", "whatsapp.net"),
        "netflix": ("netflix.com",),
    }

    for brand, official_domains in known_brands.items():
        # Check whether the brand name appears as a separate
        # hostname label or hyphen-separated word.
        pattern = rf"(?<![a-z0-9]){re.escape(brand)}(?![a-z0-9])"

        is_official = any(
            hostname == domain or hostname.endswith("." + domain)
            for domain in official_domains
        )

        if re.search(pattern, hostname) and not is_official:
            detected_indicators.append({
                "category": "brand_impersonation",
                "matched_value": brand
            })

    # Check 5: Top-level domains that are cheap and common in scam links
    suspicious_tlds = (
        "xyz", "top", "click", "link", "live", "online", "site", "shop", "club",
        "vip", "icu", "cyou", "buzz", "sbs", "pw", "tk", "ml", "ga", "cf", "gq",
        "win", "loan", "work", "support", "help", "services",
    )
    tld = hostname.rsplit(".", 1)[-1]

    if tld in suspicious_tlds:
        detected_indicators.append({
            "category": "suspicious_tld",
            "matched_value": "." + tld
        })

    # Check 6: The link downloads an Android app file directly
    if parsed_url.path.lower().endswith(".apk"):
        detected_indicators.append({
            "category": "apk_download",
            "matched_value": parsed_url.path.rsplit("/", 1)[-1]
        })

    risk_assessment = assess_risk(detected_indicators)

    return {
        "url": url,
        "risk_score": risk_assessment["risk_score"],
        "risk_level": risk_assessment["risk_level"],
        "detected_indicators": detected_indicators,
        "message": (
            "Potentially suspicious URL indicators detected."
            if detected_indicators
            else "No known suspicious URL indicators detected."
        )
    }

