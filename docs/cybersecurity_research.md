# ScamShield — Cybersecurity Research Document

**Prepared by:** Kajal Kumari (Member 4 — Cybersecurity Research, QA & Testing)  
**Project:** ScamShield — Cybersecurity Awareness Platform for Phishing, Digital Arrest Scams, and Malicious Applications

---

## 1. Introduction

Online scams and cyber frauds increasingly target everyday users through SMS, email, messaging apps (such as WhatsApp and Telegram), voice calls, video calls, deceptive websites, and malicious Android applications. Rather than exploiting technical software flaws alone, modern cybercriminals primarily rely on **social engineering**—deceiving users through fear, urgency, authority impersonation, or false promises of rewards so that victims voluntarily share confidential credentials, transfer funds, or install harmful applications.

ScamShield is designed as a cybersecurity awareness and rule-based screening platform to help ordinary users recognise warning signs in suspicious messages, URLs, and Android `.apk` files before taking action. This research document establishes the factual foundation for ScamShield's educational Awareness Centre, test dataset, and quality-assurance evaluation.

> **Scope & Limitations Note:** Rule-based screening can highlight known scam patterns, risky URL characteristics, and sensitive Android permissions, but it cannot guarantee detection of every sophisticated scam or replace independent verification through official channels.

---

## 2. Phishing Scams

### 2.1 Meaning of Phishing
Phishing is a form of cyberattack in which attackers impersonate legitimate organisations—such as banks, government departments, courier services, e-commerce platforms, or technical support teams—via deceptive messages, emails, or websites in order to steal sensitive personal, financial, or login information.

### 2.2 How Phishing Attacks Work
1. **Lure / Pretext:** The attacker sends a message claiming an urgent issue (e.g., KYC expiry, blocked account, unpaid utility bill, failed parcel delivery) or an attractive offer (cashback, prize, job).
2. **Deceptive Link:** The message includes a shortened link, an IP-based URL, or a lookalike domain (domain spoofing / typosquatting).
3. **Fake Login or Collection Page:** Clicking the link opens a cloned webpage mimicking a real bank, payment portal, or service provider, asking the user to enter usernames, passwords, card details, UPI PINs, or OTPs.
4. **Credential Theft & Abuse:** Once submitted, the attacker captures the credentials immediately to access the victim's account or authorise unauthorised transactions.

### 2.3 Common Phishing Variations
- **Fake Bank Messages:** SMS or emails claiming *"Your bank account will be suspended today due to incomplete KYC"* or *"Unusual login detected—verify immediately"*.
- **Fake Customer-Support Messages:** Fraudulent helplines found via search engines or unsolicited messages pretending to be bank, telecom, or wallet support agents who ask users to click a "refund" or "verification" link.
- **Email Phishing vs. SMS Phishing (Smishing):**
  - *Email phishing* often uses spoofed display names, official-looking logos, and urgent HTML templates.
  - *Smishing (SMS phishing)* uses short, urgent text messages with shortened URLs (`bit.ly`, `tinyurl.com`, etc.) or random mobile numbers.
- **Suspicious Links & Fake Login Pages:** Links using unencrypted `http://`, raw IP addresses (e.g., `http://192.0.2.10/login`), misleading subdomains (e.g., `https://bank-login.example.net`), or misspelled brand names.
- **Impersonation Techniques:** Copying official branding, using sender IDs similar to banks, or referencing real-sounding department names (KYC team, tax department, electricity board).

### 2.4 Warning Signs of Phishing
- Urgent deadlines (*"act within 2 hours"*, *"account will be blocked today"*).
- Generic greetings (*"Dear Customer"*) paired with threats or unexpected rewards.
- Links whose root domain does not match the official organisation domain.
- Requests for passwords, PINs, CVVs, Aadhaar/PAN details, or OTPs via links or replies.
- Spelling mistakes, awkward grammar, or mismatched sender addresses.

### 2.5 Prevention Methods
- Never click links in unexpected SMS, WhatsApp messages, or emails.
- Manually type the official website address or use the organisation's official mobile app.
- Verify suspicious alerts by calling the official customer-care number printed on your bank card or official website.
- Enable Multi-Factor Authentication (MFA) / Two-Factor Authentication (2FA) on email and financial accounts.

---

## 3. Digital-Arrest Scams

### 3.1 Meaning of Digital-Arrest Scams
A **digital-arrest scam** is a severe form of cyber extortion in which scammers impersonate law enforcement, regulatory, or investigative authorities and intimidate victims over phone or video calls into believing they are under "virtual" or "digital" arrest. Victims are kept under continuous video surveillance and coerced into transferring large sums of money to "clear their name", "verify funds", or pay fake "safe custody" / "bail" amounts.

> **Important Fact:** Under Indian law and law-enforcement procedures, there is **no concept of "digital arrest"**. Police, CBI, Enforcement Directorate (ED), Customs, RBI, and courts never arrest, interrogate, or demand money transfers over WhatsApp, Skype, or other video-call platforms.

### 3.2 How Digital-Arrest Scams Operate
1. **Initial Contact (Fake Authority Call / IVR):** Victims receive an automated or live call claiming a parcel linked to their Aadhaar/phone number contains illegal items (drugs, fake passports), or their SIM/bank account is involved in money laundering.
2. **Impersonation of Police & Government Authorities:** The call is "transferred" to scammers posing as Cyber Crime Police, CBI, Narcotics Control Bureau (NCB), Enforcement Directorate (ED), TRAI, Customs, or RBI officials.
3. **Fake Legal Notices:** Scammers send forged documents over WhatsApp or email bearing fake government emblems, fabricated FIR numbers, "arrest warrants", or fake Reserve Bank / Supreme Court letters.
4. **Threats of Arrest & Video-Call Intimidation:** Victims are ordered to join a Skype or WhatsApp video call—often showing a staged police-station backdrop with actors in uniform—and forbidden from hanging up or speaking to family members ("confidential investigation").
5. **Demands for Money & Confidential Information:** Scammers demand bank account details, identity documents, and immediate transfers (RTGS/NEFT/IMPS/UPI) into "verification" or "RBI safe custody" accounts, falsely promising the money will be refunded after clearance.

### 3.3 Warning Signs of Digital-Arrest Scams
- Unsolicited calls claiming your phone number, Aadhaar, or parcel is linked to a crime.
- Demands to stay on a continuous video call (WhatsApp, Skype, Zoom) under threat of immediate arrest.
- Secrecy instructions (*"Do not tell anyone, not even your family or bank"*).
- Forged arrest warrants or court/police notices received via messaging apps.
- Requests to transfer money to "verify" innocence, pay fines online, or deposit into "safe custody" accounts.

### 3.4 Prevention and Reporting Methods
- **Do Not Panic & Disconnect:** Hang up immediately if someone threatens digital arrest or demands money over a video call.
- **Verify Independently:** Contact your local police station directly or verify through official government channels.
- **Do Not Transfer Funds or Share Documents:** Never share Aadhaar, PAN, bank details, or transfer money during an unverified call.
- **Report Immediately:** Call the National Cyber Crime Helpline **1930** (if money is lost or attempted) and file a report on `https://www.cybercrime.gov.in`, or report the fraudulent call/number via **Chakshu** on `https://www.sancharsaathi.gov.in`.

---

## 4. OTP and Banking Fraud

### 4.1 OTP Theft
A One-Time Password (OTP) is a single-use security code sent to authorise logins or financial transactions. Scammers steal OTPs by posing as bank staff, delivery agents (e.g., "cancel order OTP"), KYC agents, or friends in distress, tricking victims into reading out or forwarding the OTP.

### 4.2 Fake Bank Notifications
Fraudsters send SMS messages resembling bank transaction alerts (e.g., *"Rs. 45,000 debited—click here to block"* or *"Your netbanking password expires today"*). Panicked recipients click the link or call the fake helpline number listed inside the SMS.

### 4.3 UPI Fraud & Fake Payment Requests
- **Collect-Request Trap:** Scammers pretending to be buyers on marketplaces send a UPI **Collect / Pay Request** instead of sending money, claiming the victim must enter their UPI PIN to *receive* funds. **Rule:** A UPI PIN is **only** required to *send* money, never to receive money.
- **QR Code Scam:** Scanning a QR code and entering a UPI PIN authorises a debit, not a credit.
- **Fake Screenshot / Refund Scam:** Attackers send edited payment screenshots claiming they overpaid and ask the victim to refund the difference.

### 4.4 Banking Impersonation, PIN & Password Theft
Scammers impersonate bank relationship managers or customer care and ask for ATM PINs, CVV numbers, internet banking passwords, or ask victims to install remote screen-sharing apps (which let attackers watch OTPs and banking screens live).

### 4.5 Urgent Payment Requests
Attackers create fabricated emergencies—fake medical crises from hacked friend accounts, fake tax penalties, or overdue electricity/gas disconnection threats (*"Power will be cut tonight at 9:30 PM"*).

### 4.6 Prevention Methods
- Never share OTPs, UPI PINs, ATM PINs, CVVs, or passwords with anyone—banks and RBI never ask for them.
- Remember: entering your UPI PIN always **deducts** money; receiving money never requires a PIN or scanning a QR code.
- Never download screen-sharing or remote-access apps at the instruction of an unknown caller.
- Call your bank using only the official number on the back of your card or on the bank's official website.

---

## 5. Malicious Applications

### 5.1 Meaning of Malicious Applications
Malicious applications (malware / trojans / spyware) are harmful software programs disguised as legitimate apps—such as banking tools, government services, loan apps, parcel trackers, or video players—designed to steal data, intercept OTPs, spy on users, or control the device remotely.

### 5.2 Fake Android Applications & Untrusted APK Distribution
On Android, applications are packaged as `.apk` (Android Package) files. While official stores like Google Play perform security screening, cybercriminals frequently distribute malicious `.apk` files directly through:
- WhatsApp/Telegram messages (e.g., *"RTO e-Challan.apk"*, *"Wedding Invitation.apk"*, *"PM Kisan Yojana.apk"*, *"Bank KYC Update.apk"*).
- Phishing websites mimicking official app stores or banks.
- Fake SMS links offering "urgent app updates".

### 5.3 Fake Application Updates
Users are tricked with pop-ups or messages claiming their banking app, messaging app, or browser is outdated and must be updated immediately by downloading an APK link.

### 5.4 Dangerous Permissions
Malicious APKs commonly request excessive or high-risk Android permissions unrelated to their stated purpose, including:
- `READ_SMS` / `RECEIVE_SMS` / `SEND_SMS`: Reading incoming bank OTPs and sending spam links to contacts.
- `SYSTEM_ALERT_WINDOW`: Drawing fake login screens (overlays) on top of real banking apps to capture credentials.
- `REQUEST_INSTALL_PACKAGES`: Installing additional hidden malware without clear user awareness.
- `READ_CONTACTS` / `READ_CALL_LOG` / `WRITE_CALL_LOG`: Harvesting personal networks for extortion (common in predatory loan apps).
- `RECORD_AUDIO` / `CAMERA` / `ACCESS_FINE_LOCATION`: Covert surveillance (spyware).
- `MANAGE_EXTERNAL_STORAGE`: Accessing private files and documents stored on the device.

### 5.5 Spyware and Information Theft
Once installed, spyware can silently forward SMS OTPs to attacker servers, log keystrokes or screen overlays, harvest contacts and photos for blackmail, and hide its app icon from the launcher.

### 5.6 Warning Signs & Safe Installation Practices
**Warning Signs:**
- An `.apk` file sent directly in a chat group or by an unknown contact.
- A tiny utility (e.g., "invitation card" or "electricity bill viewer") requesting SMS, call-log, or overlay permissions.
- Disabling "Play Protect" or enabling "Install unknown apps" at a stranger's request.

**Safe Installation Practices:**
- Install apps only from official app stores (such as Google Play Store).
- Keep Google Play Protect enabled and keep your Android OS updated.
- Review app permissions before and after installation; deny SMS, Accessibility, or Overlay permissions unless strictly necessary.
- If a suspicious APK was already installed: disconnect from the internet (turn on Aeroplane mode / Wi-Fi off), uninstall the app, alert your bank immediately, change banking/email passwords from a clean device, and run a security scan or factory reset if needed.

---

## 6. Social Engineering

Social engineering is the psychological manipulation of people into performing unsafe actions or divulging confidential information. Common tactics observed across phishing, digital-arrest, and APK scams include:

1. **Impersonation:** Pretending to be a trusted institution (bank, police, government portal, courier company, employer, or relative).
2. **Fear-Based Manipulation:** Threatening account freeze, SIM deactivation, utility disconnection, legal action, or arrest.
3. **Urgency:** Imposing artificial countdowns (*"within 30 minutes"*, *"today only"*, *"act immediately"*) to block critical thinking.
4. **Greed-Based Messages & Fake Rewards:** Promising lottery winnings, unexpected refunds, tax rebates, cashbacks, or high-paying easy jobs in exchange for a small "registration" or "processing" fee.
5. **Authority Impersonation:** Exploiting respect or fear of police, judges, tax officers, or bank managers so victims obey without questioning.
6. **Requests for Sensitive Information:** Steering the conversation toward collecting OTPs, passwords, PINs, card numbers, Aadhaar/PAN scans, or remote device access.

---

## 7. Summary of Key Warning Signs

| Threat Category | Common Warning Signs |
| --- | --- |
| **Phishing Messages** | Urgent threats of account suspension, unexpected prize/refund claims, shortened or lookalike links, requests for credentials |
| **Digital Arrest Scams** | Calls claiming crime/parcel involvement, forced continuous video calls, fake police uniforms/notices, demands for "safe custody" transfers |
| **OTP & Banking Frauds** | Requests to share OTP/PIN/CVV, UPI collect requests to "receive" money, QR codes to claim refunds, fake customer-care numbers |
| **Suspicious URLs** | Raw IP addresses (`http://192.0.2.x`), unencrypted `http://`, URL shorteners hiding destinations, misspelled or extra-subdomain brand names |
| **Malicious APKs** | `.apk` files shared via WhatsApp/SMS, fake KYC/challan/invitation apps, requests for SMS + Overlay + Install-Packages permissions |

---

## 8. Prevention Methods

1. **Pause and Verify:** Never act immediately on urgent threats or too-good-to-be-true offers. Verify through official websites or verified numbers.
2. **Protect Credentials:** Never share OTPs, UPI PINs, ATM PINs, passwords, or CVVs with anyone.
3. **Inspect Links Safely:** Check the actual domain name carefully before entering login details; avoid clicking unknown shortened links.
4. **Restrict App Sources:** Install apps only from official app stores and do not install `.apk` files received via chat or SMS.
5. **Use Strong Authentication:** Enable Two-Factor Authentication (2FA) and transaction alerts on all bank accounts and emails.
6. **Never Use Screen-Sharing with Strangers:** Uninstall or avoid apps like remote-desktop tools when requested by unknown callers.

---

## 9. Reporting Procedures (India)

If you receive a suspicious communication or experience cyber fraud:

1. **Immediate Action (Golden Hour for Financial Fraud):**
   - Call **1930** (National Cyber Crime Helpline, 24×7) immediately to report financial cyber fraud so authorities can attempt to freeze siphoned funds.
   - Contact your **bank / payment app** immediately to block compromised cards, netbanking, or UPI IDs.
2. **File an Official Online Complaint:**
   - Visit the **National Cyber Crime Reporting Portal**: [https://www.cybercrime.gov.in](https://www.cybercrime.gov.in) (operated under the Indian Cyber Crime Coordination Centre — I4C, Ministry of Home Affairs).
3. **Report Suspected Fraud Calls/SMS/WhatsApp (Before or Without Financial Loss):**
   - Use the **Chakshu** facility on the Department of Telecommunications **Sanchar Saathi** portal: [https://www.sancharsaathi.gov.in](https://www.sancharsaathi.gov.in).
4. **Preserve Evidence:**
   - Save screenshots of messages, chat logs, caller numbers, fake legal notices, suspicious URLs, email headers, bank SMS alerts, and transaction IDs/UTR numbers.
   - Do **not** delete chat threads or transaction receipts before reporting.

---

## 10. Reliable Research Sources

All guidance in this document is grounded in official Indian cybersecurity and financial-regulatory public awareness resources:

1. **CERT-In (Indian Computer Emergency Response Team, MeitY):** Official Cybersecurity Advisories and Scam Prevention Guidelines (including Advisory CIAD-2024-0050 on Preventing Online Scams) — [https://www.cert-in.org.in](https://www.cert-in.org.in)
2. **I4C / Ministry of Home Affairs — National Cyber Crime Reporting Portal:** Official cybercrime complaint portal and 24×7 Financial Fraud Helpline **1930** — [https://www.cybercrime.gov.in](https://www.cybercrime.gov.in)
3. **Reserve Bank of India (RBI):** Public Awareness Campaign (*"RBI Kehta Hai — Jaankaar Baniye, Satark Rahiye"*) on digital arrest, OTP, and banking safety — [https://www.rbi.org.in](https://www.rbi.org.in)
4. **RBI Sachet Portal:** Official portal to check authorised financial entities and report unauthorised deposit schemes — [https://sachet.rbi.org.in](https://sachet.rbi.org.in)
5. **Department of Telecommunications (DoT) — Sanchar Saathi / Chakshu:** Citizen portal for reporting suspected fraud calls, SMS, and WhatsApp communications — [https://www.sancharsaathi.gov.in](https://www.sancharsaathi.gov.in)
