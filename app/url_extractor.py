import re
def extract_urls(message):
    if not isinstance(message,str):
        raise TypeError("Message must be a string.")
    urls = []
    found_urls = re.findall(r"https?://\S+", message)
    for url in found_urls:
        cleaned_url = url.rstrip(".,;!?)")
        urls.append(cleaned_url)
    return urls