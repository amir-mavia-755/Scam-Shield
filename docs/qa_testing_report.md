# ScamShield — Quality Assurance (QA) & Integration Testing Report

**Prepared by:** Kajal Kumari (Member 4 — QA, Automated Testing & Integration)  
**Test Environment:** Windows, Python 3.13.7 (`.venv`), Flask 3.1.3, androguard 4.1.4  
**Automated Test Command:** `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`  
**Automated Suite Result:** **75 tests ran in 0.088s — OK (75 Passed, 0 Failed, 0 Errors)**

---

## 1. Testing Scope & Methodology

This QA report records genuine results observed from:
1. **Automated Unit & Route Tests** (`tests/test_detector.py`, `tests/test_keyword_detector.py`, `tests/test_risk_scorer.py`, `tests/test_url_detector.py`, `tests/test_url_analyzer.py`, `tests/test_app_routes.py`).
2. **Automated Flask Integration Tests** (`tests/test_integration.py`).
3. **Live Local Server HTTP Integration Checks** against `python -m app.app` (`http://127.0.0.1:5000`).
4. **Dataset Evaluation** documented in [`tests/test_cases.md`](../tests/test_cases.md).

> **Browser Rendering Note:** Live Chrome DevTools browser automation could not be executed in this session because the `chrome_devtools` MCP server was unavailable. All backend routes, HTML template output, CSS breakpoints (`@media (max-width: 960px)`, `768px`, `540px`), JavaScript API bindings, and live HTTP responses were verified directly; manual visual inspection in Chrome/Edge DevTools is recommended for final screenshot capture before demonstration.

---

## 2. Functional Testing Summary

| Area | Check Performed | Observed Result | Status |
| --- | --- | --- | --- |
| Homepage (`GET /`) | Verified HTTP 200 and presence of hero, Message/URL/APK Checker sections, and Cyber Safety Awareness Centre | Returned HTTP 200 with all views and 7 Awareness Centre topics (`1930`, `cybercrime.gov.in`, `sancharsaathi.gov.in`) | Pass |
| Static Assets | Requested `/static/css/style.css` and `/static/js/script.js` from live server | Both returned HTTP 200 with responsive rules and `/analyze-message`, `/analyze-url`, `/analyze-apk` bindings | Pass |
| Message Submission | Submitted normal, OTP, KYC, digital-arrest, and combined message+URL payloads to `/analyze-message` | Returned expected JSON with `message_analysis`, `extracted_urls`, `url_analysis`, `overall_risk_score`, `overall_risk_level` | Pass |
| URL Submission | Submitted HTTPS, HTTP, IP-based, shortener, and impersonation URLs to `/analyze-url` | Returned HTTP 200 with `risk_score`, `risk_level`, `detected_indicators`, and explanatory `message` | Pass |
| APK Validation & Analysis | Tested missing file, `.txt` file, missing `AndroidManifest.xml`, missing `.dex`, malformed manifest, and mocked valid APK | Rejected invalid files with HTTP 400 JSON; cleaned up temporary files after analysis | Pass |
| Awareness Centre | Verified all 6 educational cards + Reporting & Response section in `#about` | Present in rendered HTML and styled with responsive `.awareness-grid` and `.awareness-reporting-grid` | Pass |

---

## 3. Input Validation & Error-Handling Testing

| Test Scenario | Input / Request | Observed HTTP & Body | Status |
| --- | --- | --- | --- |
| Empty / whitespace message | `{"message": "   "}` | HTTP 400 `{"error": "Please enter a message to analyze."}` | Pass |
| Message > 5000 chars | `"a" * 5001` | HTTP 400 `{"error": "Message must be 5000 characters or fewer."}` | Pass |
| Non-string message | `{"message": 12345}` | HTTP 400 `{"error": "Please enter a message to analyze."}` | Pass |
| Malformed JSON body | `"not-json"` with `application/json` | HTTP 400 `{"error": "Please enter a message to analyze."}` | Pass |
| Empty / whitespace URL | `{"url": ""}` / `{"url": "   "}` | HTTP 400 `{"error": "Please enter a website URL."}` | Pass |
| URL > 2048 chars | `"https://example.com/" + "a"*2050` | HTTP 400 `{"error": "URL is too long."}` | Pass |
| URL with internal space | `{"url": "https://example .com"}` | HTTP 400 `{"error": "Please enter a valid URL."}` | Pass |
| Unsupported URL scheme | `{"url": "ftp://example.com/file"}` | HTTP 400 `{"error": "Please enter a valid HTTP or HTTPS URL."}` | Pass |
| Non-string URL | `{"url": 12345}` | HTTP 400 `{"error": "Please enter a website URL."}` | Pass |
| Unknown route | `GET /nonexistent-endpoint` | HTTP 404 | Pass |
| Repeated submissions | Same OTP payload sent twice | Identical deterministic JSON response (`30`, `Medium`) | Pass |
| Malformed IPv6 URL inside message | `{"message": "Click http://[::1/login now"}` | **HTTP 500 Internal Server Error** (`ValueError: Invalid IPv6 URL`) | **Fail (BUG-001)** |

---

## 4. False-Positive Testing

| Test ID | Test Input | Actual Result | Why the Warning May Be Incorrect | Suggested Improvement (Handoff to Junaid) |
| --- | --- | --- | --- | --- |
| `MSG-13` | `Urgent reminder: please submit the lab report immediately before 5 PM.` | `risk_score: 20` (`Low`), flagged `urgent_language` (`urgent`, `immediately`) with `"Potential scam indicators detected."` | Legitimate workplace/academic reminders frequently use `"urgent"` and `"immediately"` without requesting money, links, or credentials. | Avoid marking `urgent_language` alone as a scam warning unless paired with links, threats, or credential/payment requests, or refine message phrasing. |
| `MSG-14` | `Never share your OTP or share your password with anyone, even bank staff.` | `risk_score: 30` (`Medium`), flagged `sensitive_information` (`share your otp`, `share your password`) | This is cybersecurity *awareness advice* telling the user **not** to share credentials; substring matching ignores the negation `"never"`. | Add negation-aware checks (e.g., `"never share your otp"`, `"do not share"`) before raising `sensitive_information`. |

---

## 5. False-Negative Testing

| Test ID | Test Input | Expected Warning | Actual Result | Missing Warning Signs | Suggested Improvement (Handoff to Junaid) |
| --- | --- | --- | --- | --- | --- |
| `MSG-15` | `TRAI Alert: Your mobile number will be disconnected in 2 hours. CBI investigation ongoing, join Skype video call now and transfer security deposit.` | Digital arrest / authority impersonation & financial threat | `risk_score: 0` (`Low`), `[]` | `TRAI`, `CBI`, `video call`, `Skype`, `disconnected`, `security deposit` | Expand `impersonation` and `financial_threats` phrases in `app/detector.py` to cover Indian digital-arrest terminology (`CBI`, `TRAI`, `customs`, `ED`, `video call`, `safe custody`). |
| `MSG-16` | `Your RTO e-Challan is pending. Download and install rto_challan_2026.apk sent on WhatsApp to view details.` | Malicious APK lure warning | `risk_score: 0` (`Low`), `[]` | `.apk`, `download and install`, `e-challan` | Add an APK-distribution indicator category or phrases in `app/detector.py` for `.apk` lures. |
| `URL-06` | `https://paypa1-secure.example.com/login` | Brand impersonation / typosquatting | `risk_score: 0` (`Low`), `[]` | Lookalike substitution (`paypa1` for `paypal`) | Add simple typosquatting / homoglyph checks and expand `known_brands` beyond `paypal` and `google`. |
| `URL-08` | `https://login.verify.account.security.example.com/auth` | Excessive subdomains | `risk_score: 0` (`Low`), `[]` | Subdomain depth >= 4 | Add a subdomain-count heuristic in `app/url_detector.py`. |
| `URL-09` | `https://google.com@example.com/login` | Userinfo `@` credential spoofing | `risk_score: 0` (`Low`), `[]` | `@` symbol before real hostname (`parsed_url.username`) | Flag URLs containing `@` / userinfo (`parsed_url.username` or `parsed_url.password`) in `app/url_detector.py`. |

---

## 6. Integration Testing Summary

The end-to-end integration workflow was verified both via `tests/test_integration.py` (Flask test client) and live HTTP requests against `http://127.0.0.1:5000`:
- `GET /` serves the updated `index.html` containing all 5 navigation views (`Home`, `Message Checker`, `URL Checker`, `APK Checker`, `About`) and Kajal's 7-part Cyber Safety Awareness Centre.
- `POST /analyze-message` coordinates `url_extractor.extract_urls()`, `detector.analyze_message()`, `url_detector.analyze_url()`, and `risk_scorer.assess_risk()` via `combined_detector.analyze_combined()`, returning accurate unified JSON.
- `POST /analyze-url` validates inputs, blocks invalid schemes/whitespace/>2048-char inputs with HTTP 400, and returns accurate per-URL JSON.
- `POST /analyze-apk` validates file presence and `.apk` extension, checks ZIP/manifest/DEX structure via `apk_detector.py`, and deletes temporary files cleanly.

---

## 7. Recommendations

1. **Fix `BUG-001` (High priority — Amir):** Wrap `analyze_url()` calls inside `analyze_combined()` or `/analyze-message` to catch `ValueError` (such as malformed IPv6 URLs like `http://[::1`) gracefully instead of returning HTTP 500.
2. **Improve Detection Rules (Medium priority — Junaid):** Add `@` userinfo detection, excessive subdomain detection, Indian banking/government brands, negation handling (`never share`), and digital-arrest/APK lure phrases.
3. **Remove Dead Code (Low priority — Amir):** Remove or deprecate unused `detect_scam_signs()` in `app/app.py`.
4. **Manual Visual Check (Kajal / Ayesha):** Open `http://127.0.0.1:5000` in Chrome desktop and DevTools mobile view (`375×812`) to capture demo screenshots of all views and the Cyber Safety Awareness Centre.
