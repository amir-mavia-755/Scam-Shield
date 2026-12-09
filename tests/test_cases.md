# ScamShield — Testing Dataset & Test Cases

**Prepared by:** Kajal Kumari (Member 4 — QA & Testing)  
**Scoring System Reference:** `app/risk_scorer.py` (`Low`: 0–24, `Medium`: 25–49, `High`: 50–100)  
**Test Safety Policy:** All URLs use reserved documentation domains (`example.com`, `example.net`, `example.org`) or reserved documentation IP space (`192.0.2.0/24`). Suspicious links were never visited in a browser or fetched over the network.

---

## 1. Message Test Cases (`POST /analyze-message` / `analyze_combined`)

| Test ID | Input | Input type | Expected warning | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| MSG-01 | `Hi Riya, are we still meeting at 4 PM for project review?` | Message | None | Low risk (`0/100`), no indicators | HTTP 200; `overall_risk_score: 0`, `overall_risk_level: "Low"`, `combined_indicators: []` | Pass |
| MSG-02 | `Rs. 1,250.00 debited from A/c XX1234 on 09-12-2026 via UPI. If not done by you, call your bank official helpline.` | Message | None | Low risk (`0/100`), no indicators | HTTP 200; `overall_risk_score: 0`, `overall_risk_level: "Low"`, `combined_indicators: []` | Pass |
| MSG-03 | `Dear user, please share your OTP to complete account verification.` | Message | `sensitive_information` (`share your otp`) | Medium risk (`30/100`) | HTTP 200; `overall_risk_score: 30`, `overall_risk_level: "Medium"`, indicator: `sensitive_information: share your otp` | Pass |
| MSG-04 | `Your account has been suspended. Update your KYC immediately to avoid permanent block.` | Message | `urgent_language`, `impersonation` | High risk (`50/100`) | HTTP 200; `overall_risk_score: 50`, `overall_risk_level: "High"`, indicators: `immediately`, `your account has been suspended`, `update your kyc` | Pass |
| MSG-05 | `Ministry Notice: Your PAN-Aadhaar link failed. Urgent action needed: update your KYC at http://example.com/kyc` | Message | `urgent_language`, `impersonation`, `unencrypted_http` | High risk (`60/100`), URL extracted | HTTP 200; `overall_risk_score: 60`, `overall_risk_level: "High"`, extracted `http://example.com/kyc` | Pass |
| MSG-06 | `This is Police Officer Sharma from Cyber Crime. You are under digital arrest. Pay the fine immediately to avoid warrant.` | Message | `urgent_language`, `financial_threats`, `impersonation` | High risk (`75/100`) | HTTP 200; `overall_risk_score: 75`, `overall_risk_level: "High"`, 4 indicators (`immediately`, `pay the fine`, `police officer`, `digital arrest`) | Pass |
| MSG-07 | `URGENT: Pay immediately or send money now to avoid service disconnection today.` | Message | `urgent_language`, `financial_threats` | Medium risk (`45/100`) | HTTP 200; `overall_risk_score: 45`, `overall_risk_level: "Medium"`, 4 indicators | Pass |
| MSG-08 | `Congratulations! Claim your prize of Rs 50,000 by paying a small registration fee today.` | Message | `financial_threats` | Medium risk (`25/100`) | HTTP 200; `overall_risk_score: 25`, `overall_risk_level: "Medium"`, indicators: `registration fee`, `claim your prize` | Pass |
| MSG-09 | `Bank support here. Please send your password and card details to reactivate netbanking.` | Message | `sensitive_information` | Medium risk (`30/100`) | HTTP 200; `overall_risk_score: 30`, `overall_risk_level: "Medium"`, indicators: `send your password`, `card details` | Pass |
| MSG-10 | `Enter your password and share your PIN immediately to secure your wallet.` | Message | `urgent_language`, `sensitive_information` | High risk (`50/100`) | HTTP 200; `overall_risk_score: 50`, `overall_risk_level: "High"`, 3 indicators | Pass |
| MSG-11 | `Your parcel is held. Track here: http://192.0.2.10/track or http://bit.ly/demo-track` | Message | `ip_address`, `unencrypted_http`, `url_shortener` | High risk (`55/100`), 2 URLs extracted | HTTP 200; `overall_risk_score: 55`, `overall_risk_level: "High"`, 2 URLs analysed (`40` and `25`) | Pass |
| MSG-12 | `URGENT! Police officer notice: your account will be blocked. Share your OTP and pay the fine at https://paypal.com.example.net/verify` | Message | `urgent_language`, `sensitive_information`, `financial_threats`, `impersonation`, `brand_impersonation` | High risk (`100/100` capped) | HTTP 200; `overall_risk_score: 100`, `overall_risk_level: "High"`, 6 combined indicators | Pass |
| MSG-13 | `Urgent reminder: please submit the lab report immediately before 5 PM.` | Message | None expected (legitimate work reminder) | Low risk, ideally no scam warning (False-Positive check) | HTTP 200; `overall_risk_score: 20`, `overall_risk_level: "Low"`, flagged `urgent_language` (`urgent`, `immediately`) | Fail (False Positive) |
| MSG-14 | `Never share your OTP or share your password with anyone, even bank staff.` | Message | None expected (safety advice with negation) | Low risk, no warning (False-Positive check) | HTTP 200; `overall_risk_score: 30`, `overall_risk_level: "Medium"`, flagged `sensitive_information` | Fail (False Positive) |
| MSG-15 | `TRAI Alert: Your mobile number will be disconnected in 2 hours. CBI investigation ongoing, join Skype video call now and transfer security deposit.` | Message | Impersonation / digital-arrest coercion | Medium or High risk (False-Negative check) | HTTP 200; `overall_risk_score: 0`, `overall_risk_level: "Low"`, `combined_indicators: []` | Fail (False Negative) |
| MSG-16 | `Your RTO e-Challan is pending. Download and install rto_challan_2026.apk sent on WhatsApp to view details.` | Message | Malicious APK / lure warning | Medium or High risk (False-Negative check) | HTTP 200; `overall_risk_score: 0`, `overall_risk_level: "Low"`, `combined_indicators: []` | Fail (False Negative) |
| MSG-17 | `   ` (whitespace-only) | Message | Input validation error | HTTP 400 validation error | HTTP 400; `{"error": "Please enter a message to analyze."}` | Pass |
| MSG-18 | `Hello! 😊 Testing symbols @#$%^&*() नमस्ते` | Message | None | HTTP 200, Low risk (`0/100`), graceful Unicode handling | HTTP 200; `overall_risk_score: 0`, `overall_risk_level: "Low"` | Pass |
| MSG-19 | `Click http://[::1/login now` | Message | Graceful handling or 400 error | Should not crash server | Unhandled `ValueError: Invalid IPv6 URL` -> HTTP **500** Internal Server Error | Fail (Bug BUG-001) |

---

## 2. URL Test Cases (`POST /analyze-url` / `analyze_url`)

| Test ID | Input | Input type | Expected warning | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| URL-01 | `https://example.com` | URL | None | Low risk (`0/100`) | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Pass |
| URL-02 | `https://accounts.google.com` | URL | None (official domain) | Low risk (`0/100`) | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Pass |
| URL-03 | `http://example.com/login` | URL | `unencrypted_http` | Low risk (`10/100`) | HTTP 200; `risk_score: 10`, `risk_level: "Low"`, `unencrypted_http` | Pass |
| URL-04 | `http://192.0.2.10/login` | URL | `ip_address`, `unencrypted_http` | Medium risk (`40/100`) | HTTP 200; `risk_score: 40`, `risk_level: "Medium"`, 2 indicators | Pass |
| URL-05 | `https://paypal.com.example.net/login` | URL | `brand_impersonation` (`paypal`) | Medium risk (`30/100`) | HTTP 200; `risk_score: 30`, `risk_level: "Medium"`, `brand_impersonation: paypal` | Pass |
| URL-06 | `https://paypa1-secure.example.com/login` | URL | Typosquatting / brand impersonation | Should flag lookalike brand pattern (False-Negative check) | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Fail (False Negative) |
| URL-07 | `https://bit.ly/example-link` | URL | `url_shortener` (`bit.ly`) | Low risk (`15/100`) | HTTP 200; `risk_score: 15`, `risk_level: "Low"`, `url_shortener: bit.ly` | Pass |
| URL-08 | `https://login.verify.account.security.example.com/auth` | URL | Excessive subdomains | Should note excessive subdomain structure (False-Negative check) | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Fail (False Negative) |
| URL-09 | `https://google.com@example.com/login` | URL | Userinfo `@` credential spoofing | Should flag `@` spoofing / hidden destination (False-Negative check) | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Fail (False Negative) |
| URL-10 | `https://example.com/login?user=test&redirect=http://example.org` | URL | None (or open-redirect query note) | Low risk (`0/100`) under current rules | HTTP 200; `risk_score: 0`, `risk_level: "Low"`, `detected_indicators: []` | Pass |
| URL-11 | `example.com/support` (no scheme) | URL | None (`https://` prepended) | HTTP 200, Low risk (`0/100`) | HTTP 200; normalized to `https://example.com/support`, `risk_score: 0` | Pass |
| URL-12 | `ftp://example.com/file` | URL | Invalid HTTP/HTTPS scheme | HTTP 400 validation error | HTTP 400; `{"error": "Please enter a valid HTTP or HTTPS URL."}` | Pass |
| URL-13 | `https://example .com` (contains space) | URL | Invalid URL whitespace | HTTP 400 validation error | HTTP 400; `{"error": "Please enter a valid URL."}` | Pass |
| URL-14 | `""` (empty string) | URL | Empty input error | HTTP 400 validation error | HTTP 400; `{"error": "Please enter a website URL."}` | Pass |
| URL-15 | `https://example.com/` + 2050 × `'a'` | URL | Length > 2048 chars | HTTP 400 length validation error | HTTP 400; `{"error": "URL is too long."}` | Pass |
