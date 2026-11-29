# Application

ScamShield

## Project Overview

ScamShield is a Cybersecurity Awareness Platform designed to help users screen suspicious messages, URLs, and Android APK files, understand detected warning signs, and learn practical online safety precautions.

## Technologies Used

- **HTML** – Structures the multi-view web interface (`app/templates/index.html`).
- **CSS** – Styles the dark cybersecurity theme, interactive micro-interactions, and responsive layouts (`app/static/css/style.css`).
- **JavaScript** – Handles client-side view transitions, validation, loading/error states, drag-and-drop APK selection, and Flask API calls (`app/static/js/script.js`).
- **Python & Flask** – Runs the web server and connects frontend requests to the rule-based detection modules (`app/app.py`).

## Main Features

1. **Homepage & Navigation** – Responsive navigation bar (`Home`, `Message Checker`, `URL Checker`, `APK Checker`, `About`) and clickable scanner cards with smooth transitions.
2. **Message Checker (`/analyze-message`)** – Validates up to 5000 characters, offers preset scam examples, displays a risk score gauge, risk level badge, detected warning indicators, extracted URLs, and individual URL risk analysis.
3. **URL Checker (`/analyze-url`)** – Supports submitting one or multiple URLs (one per line) and displays per-URL risk scores, levels, and detected indicators without visiting the links.
4. **APK Checker (`/analyze-apk`)** – Drag-and-drop or file-browser `.apk` upload (up to 100 MB), static manifest/permission/combination inspection via `analyze_apk()`, and immediate temporary file cleanup. Uploaded APKs are never installed or executed.
5. **About & Cyber Safety Awareness Centre** – Concise educational cards covering phishing messages, digital arrest scams, OTP/password theft, suspicious URLs/domain spoofing, malicious APKs, and tool limitations.

## Frontend Responsibilities (Ayesha)

- Designing and structuring the responsive multi-view UI (`index.html`, `style.css`, `script.js`).
- Implementing client-side input validation, character counter (`0 / 5000`), clear/reset actions, loading/error states, and preset message examples.
- Connecting the frontend cleanly to `/analyze-message`, `/analyze-url`, and `/analyze-apk`.
- Developing the Cyber Safety Awareness Centre content and maintaining frontend documentation.

## Important Note & Limitations

- Detection relies on predefined rule-based heuristics and permission weights.
- New or sophisticated scam patterns may not be detected, and legitimate messages or apps may occasionally trigger indicators.
- A low risk score is a heuristic indicator, **not** a guarantee of safety or proof of malicious intent.
- Users should independently verify unexpected messages, links, and applications through official channels.

## Running Locally

From the repository root:

```bash
python -m app.app
```

Then open `http://127.0.0.1:5000` in your browser. (`app.py` runs with `debug=False` for safe shared-network demos.)

## Testing and Validation Scenarios

| No. | Test Scenario | Expected Result | Status |
| --- | --- | --- | --- |
| 1 | Normal message | Low risk, no suspicious indicators | Checked in previous integration |
| 2 | Suspicious message | Warning indicators and risk level displayed | Checked in previous integration |
| 3 | Normal HTTPS URL | Low risk, no known indicators | Checked in previous integration |
| 4 | Suspicious URL | URL warning indicators and risk level displayed | Checked in previous integration |
| 5 | Empty message | Input validation message displayed | Checked in previous integration |
| 6 | Empty URL | Input validation message displayed | Checked in previous integration |
| 7 | Invalid URL | Invalid URL validation message displayed | Checked in previous integration |
| 8 | Message with multiple indicators | Multiple indicators and combined risk displayed | Checked in previous integration |
| 9 | Message with no suspicious indicators | Low risk and no indicators displayed | Checked in previous integration |
| 10 | Multiple URL analysis | Each submitted URL is analysed separately and its result is displayed | Checked in previous integration |
| 11 | Combined message and URL analysis | Message indicators, extracted URLs, and individual URL results displayed | Checked in previous integration |
| 12 | APK validation & route tests | Rejects missing/non-`.apk` files, delegates to `analyze_apk`, cleans up temp files (`tests/test_app_routes.py`) | Added (pending Python env run) |

## Safety Recommendations

- Never share OTPs, UPI PINs, passwords, or banking credentials.
- Verify callers and senders through official channels before responding to urgent threats or payment requests.
- Avoid clicking suspicious or shortened links.
- Install Android apps only from trusted official app stores.
