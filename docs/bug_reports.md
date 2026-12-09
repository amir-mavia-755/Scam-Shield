# ScamShield — Bug Reports & Verification Log

**Maintained by:** Kajal Kumari (Member 4 — QA & Testing)  
**Policy:** Every defect listed below was directly reproduced and observed during QA and integration testing.

---

## Summary Table

| Bug ID | Title | Severity | Responsible Member | Fix Status | Retest Result |
| --- | --- | --- | --- | --- | --- |
| BUG-001 | Unhandled `ValueError` (HTTP 500) when message contains malformed IPv6 URL | High | Amir (Backend) / Junaid (Detection) | Open | Pending fix |
| BUG-002 | URL userinfo `@` spoofing (`https://google.com@example.com/login`) scores 0 | Medium | Junaid (Detection) | Open | Pending fix |
| BUG-003 | Misspelled brand domains and excessive subdomains not flagged in URL detector | Medium | Junaid (Detection) | Open | Pending fix |
| BUG-004 | Digital-arrest variants (CBI/TRAI/Skype) and `.apk` chat lures score 0 | Medium | Junaid (Detection) | Open | Pending fix |
| BUG-005 | Negated safety advice (`Never share your OTP`) triggers Medium false positive | Low | Junaid (Detection) | Open | Pending fix |
| BUG-006 | Unused `detect_scam_signs()` function remains in `app/app.py` | Low | Amir (Backend) | Open | Pending fix |
| BUG-007 | Root `test_apk_validation.py` fails without local `F-Droid.apk` and writes temp APKs to root | Low | Amir / Junaid | Open | Pending fix |

---

## Detailed Bug Reports

### BUG-001 — Unhandled `ValueError` (HTTP 500) on Malformed IPv6 URL inside Message
- **Description:** When a submitted message contains a string matching `https?://\S+` with an invalid IPv6 bracket sequence (e.g., `http://[::1/login`), `url_extractor.extract_urls()` extracts it and passes it to `url_detector.analyze_url()`, where Python's `urllib.parse.urlparse()` raises `ValueError: Invalid IPv6 URL`. Neither `combined_detector.analyze_combined()` nor `/analyze-message` catches `ValueError`, crashing the request with HTTP 500.
- **Steps to Reproduce:**
  1. Send `POST /analyze-message` with JSON `{"message": "Click http://[::1/login now"}`.
- **Expected Result:** Application handles the malformed embedded URL gracefully (either skips invalid URL with a warning or returns HTTP 400 JSON error) without crashing.
- **Actual Result:** Flask logs an unhandled traceback and returns HTTP `500 Internal Server Error`.
- **Observed Error Output:**
  ```text
  File "app/app.py", line 96, in analyze_message
    result = analyze_combined(message)
  File "app/combined_detector.py", line 23, in analyze_combined
    url_result = analyze_url(url)
  File "app/url_detector.py", line 27, in analyze_url
    parsed_url = urlparse(url)
  ValueError: Invalid IPv6 URL
  ```
- **Severity:** High
- **Responsible Member:** Amir (Member 1) / Junaid (Member 2)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-002 — `@` Userinfo Spoofing Not Detected in URLs
- **Description:** URLs containing `@` userinfo (such as `https://google.com@example.com/login`, where `google.com` is treated as the username and `example.com` is the real host) receive `risk_score: 0` (`Low`, no indicators detected).
- **Steps to Reproduce:**
  1. Send `POST /analyze-url` with `{"url": "https://google.com@example.com/login"}`.
- **Expected Result:** URL should be flagged for userinfo `@` / deceptive URL structure.
- **Actual Result:** HTTP 200 with `{"risk_score": 0, "risk_level": "Low", "detected_indicators": []}`.
- **Severity:** Medium
- **Responsible Member:** Junaid (Member 2)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-003 — Misspelled Brand Domains & Excessive Subdomains Not Detected
- **Description:** Lookalike typosquatted domains (e.g., `https://paypa1-secure.example.com/login`) and URLs with excessive subdomains (e.g., `https://login.verify.account.security.example.com/auth`) receive `risk_score: 0` (`Low`) because `app/url_detector.py` only checks exact `paypal` and `google` words and does not evaluate subdomain depth or character substitutions.
- **Steps to Reproduce:**
  1. Send `POST /analyze-url` with `{"url": "https://paypa1-secure.example.com/login"}` or `{"url": "https://login.verify.account.security.example.com/auth"}`.
- **Expected Result:** Suspicious lookalike or excessive-subdomain structure should raise a warning indicator.
- **Actual Result:** HTTP 200 with `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []`.
- **Severity:** Medium
- **Responsible Member:** Junaid (Member 2)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-004 — False Negatives on Common Digital-Arrest Variants & APK Lures
- **Description:** Realistic scam messages impersonating Indian agencies (`TRAI`, `CBI`, `Skype video call`, `security deposit`) or distributing malicious APKs (`rto_challan_2026.apk` via WhatsApp) receive `risk_score: 0` (`Low`) in `app/detector.py`.
- **Steps to Reproduce:**
  1. Send `POST /analyze-message` with `{"message": "TRAI Alert: Your mobile number will be disconnected in 2 hours. CBI investigation ongoing, join Skype video call now and transfer security deposit."}`
  2. Send `POST /analyze-message` with `{"message": "Your RTO e-Challan is pending. Download and install rto_challan_2026.apk sent on WhatsApp to view details."}`
- **Expected Result:** Message should trigger impersonation / threat / APK-lure warning indicators.
- **Actual Result:** HTTP 200 with `overall_risk_score: 0`, `overall_risk_level: "Low"`, `combined_indicators: []`.
- **Severity:** Medium
- **Responsible Member:** Junaid (Member 2)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-005 — Negated Security Advice Triggers False Positive (`Medium` Risk)
- **Description:** Educational or cautionary messages containing `"Never share your OTP or share your password..."` match `"share your otp"` and `"share your password"` in `app/detector.py` without checking for negation (`never`, `do not`).
- **Steps to Reproduce:**
  1. Send `POST /analyze-message` with `{"message": "Never share your OTP or share your password with anyone, even bank staff."}`
- **Expected Result:** Low risk (`0`) or context-aware handling, since the text advises against sharing OTPs.
- **Actual Result:** HTTP 200 with `overall_risk_score: 30`, `overall_risk_level: "Medium"`.
- **Severity:** Low
- **Responsible Member:** Junaid (Member 2)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-006 — Dead / Unused `detect_scam_signs()` Function in `app/app.py`
- **Description:** `app/app.py` lines 15–65 define `detect_scam_signs(message)`, which is never called by any route and returns a different dictionary structure (`risk`, `warning_signs`, `advice`) than `app/detector.py`.
- **Steps to Reproduce:** Inspect `app/app.py` lines 15–65 and search references across `app/`.
- **Expected Result:** Unused legacy helper should be removed to keep backend code clean and avoid confusion.
- **Actual Result:** Function remains defined at the top of `app/app.py`.
- **Severity:** Low
- **Responsible Member:** Amir (Member 1)
- **Fix Status:** Open
- **Retest Result:** Pending fix

---

### BUG-007 — Ad-Hoc Script `test_apk_validation.py` in Repository Root
- **Description:** `test_apk_validation.py` sits in the project root, references missing files (`F-Droid.apk`, `test.txt`, `bad.apk`), and creates temporary `.apk` files in the root directory when executed directly.
- **Steps to Reproduce:** Inspect `test_apk_validation.py` lines 10–54.
- **Expected Result:** Automated tests should live in `tests/` using `unittest` and `tempfile`/`io.BytesIO` without polluting the root directory.
- **Actual Result:** Script requires external files and creates local files in root. Proper `unittest` APK route tests are now included in `tests/test_app_routes.py` and `tests/test_integration.py`.
- **Severity:** Low
- **Responsible Member:** Amir / Junaid
- **Fix Status:** Open
- **Retest Result:** Pending cleanup decision by team
