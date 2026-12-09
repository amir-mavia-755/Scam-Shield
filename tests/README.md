# ScamShield — Automated Testing Suite

This folder contains the test dataset documentation and Python `unittest` automated test suite for ScamShield, maintained with Member 4 (Kajal Kumari) QA & Testing deliverables.

## Test Files

- [`test_cases.md`](test_cases.md) — Documented message and URL testing dataset with expected and observed results.
- [`test_detector.py`](test_detector.py) — Unit tests for `app.detector.analyze_message` (normal, banking, OTP, digital arrest, impersonation, empty, whitespace, Unicode, long messages, and invalid types).
- [`test_keyword_detector.py`](test_keyword_detector.py) — Unit tests for `app.keyword_detector.detect_suspicious_keywords`.
- [`test_risk_scorer.py`](test_risk_scorer.py) — Unit tests for `app.risk_scorer` weights, capping at 100, and Low/Medium/High classification.
- [`test_url_detector.py`](test_url_detector.py) — Unit tests for `app.url_detector.analyze_url`.
- [`test_url_analyzer.py`](test_url_analyzer.py) — Extended automated URL analysis tests covering valid/invalid URLs, empty/whitespace inputs, IP URLs, misleading subdomains, misspelled domains, shorteners, query characters, long URLs, and `extract_urls()`.
- [`test_app_routes.py`](test_app_routes.py) — Flask route tests for `/`, `/analyze-message`, `/analyze-url`, and `/analyze-apk`.
- [`test_integration.py`](test_integration.py) — End-to-end integration, Awareness Centre content, error-handling, statelessness, and APK structure validation tests.

## How to Run the Tests

From the project root (`Scam-Shield-main`), activate or use the virtual environment and run:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

(Or `python -m unittest discover -s tests -v` if `Flask` and `androguard` are installed in your active Python environment.)

## Latest Verified Execution Result

- **Command:** `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`
- **Outcome:** `Ran 75 tests in 0.088s` — **`OK`** (75 passed, 0 failed, 0 errors).
