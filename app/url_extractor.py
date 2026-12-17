import re

# Top-level domains a bare link (no http:// or www.) may end in.
_TLDS = (
    "com|in|net|org|info|co|io|me|ly|gy|at|cc|gl|id|do|app|biz|xyz|top|click|link|live|"
    "online|site|shop|store|club|vip|icu|cyou|buzz|sbs|pw|tk|ml|ga|cf|gq|win|loan|work|"
    "support|help|services|bank|sbi"
)

_URL = re.compile(
    r"(?:https?://|www\.)\S+"
    r"|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:" + _TLDS + r")(?![a-z0-9-])(?:/\S*)?",
    re.IGNORECASE,
)


def extract_urls(message):
    if not isinstance(message, str):
        raise TypeError("Message must be a string.")
    urls = []
    seen = set()
    for url in _URL.findall(message):
        cleaned_url = url.rstrip(".,;:!?)]}'\"")
        if cleaned_url and cleaned_url.lower() not in seen:
            seen.add(cleaned_url.lower())
            urls.append(cleaned_url)
    return urls
