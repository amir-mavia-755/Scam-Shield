from app.detector import analyze_message
from app.url_detector import analyze_url
from app.url_extractor import extract_urls
from app.risk_scorer import assess_risk
def analyze_combined(message):
    """
    Analyze a message and all URLs found inside it.

    Returns individual message and URL analysis,
    along with one combined risk assessment.
    """

    # Step 1: Extract URLs from the message
    extracted_urls = extract_urls(message)

    # Step 2: Analyze the complete message
    message_result = analyze_message(message)

    # Step 3: Analyze each extracted URL
    url_results = []

    for url in extracted_urls:
        try:
            url_result = analyze_url(url)
        except ValueError:
            continue  # not a usable web address after all
        url_results.append(url_result)

    # Step 4: Combine all detected indicators
    combined_indicators = message_result["detected_indicators"].copy()

    for url_result in url_results:
        combined_indicators.extend(
            url_result["detected_indicators"]
        )

    # Step 5: Calculate the overall risk
    overall_risk = assess_risk(combined_indicators)

    # Step 6: Return the complete analysis
    return {
        "message_analysis": message_result,
        "extracted_urls": extracted_urls,
        "url_analysis": url_results,
        "combined_indicators": combined_indicators,
        "overall_risk_score": overall_risk["risk_score"],
        "overall_risk_level": overall_risk["risk_level"],
    }