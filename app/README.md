# Application

ScamShield

Project Overview

ScamShield is a Cybersecurity Awareness Platform designed to help users identify suspicious messages and URLs and understand common online scams.

Technologies Used

- HTML – Structures the website.
- CSS – Styles the website and creates a responsive layout.
- JavaScript – Handles user interactions and connects the frontend to the backend.
- Python – Implements backend functionality.
- Flask – Runs the web application.

Main Features

1. Message Checker – Analyses submitted messages for suspicious warning signs.
2. URL Checker – Checks submitted URLs for suspicious patterns and security indicators.
3. Multiple URL Analysis – Allows users to submit multiple URLs, one per line, and analyse each URL individually.
4. Combined Detector – Analyses messages, identifies suspicious indicators, extracts URLs, and performs individual URL analysis.
5. Safety Awareness – Provides cybersecurity awareness information and safety recommendations.
6. Responsive Design – Supports desktop and mobile screens.

Frontend Responsibilities

- Designing the user interface.
- Creating forms and displaying analysis results.
- Connecting frontend forms to Flask backend endpoints.
- Handling loading states and errors.
- Improving mobile responsiveness and accessibility.

Project Purpose

To promote cybersecurity awareness and help users make safer decisions online.

Important Note

ScamShield provides rule-based warnings and awareness information. Its results should not be treated as a guarantee that a message or website is safe or malicious.


-----Testing and Validation-----

The following nine test scenarios were performed to check the Message Checker and URL Checker functionality.

No.| Test Scenario| Expected Result| Status
1| Normal message| Low risk, no suspicious indicators| Passed
2| Suspicious message| Warning indicators and risk level displayed| Passed
3| Normal HTTPS URL| Low risk, no known indicators| Passed
4| Suspicious URL| URL warning indicators and risk level displayed| Passed
5| Empty message| Input validation message displayed| Passed
6| Empty URL| Input validation message displayed| Passed
7| Invalid URL| Invalid URL validation message displayed| Passed
8| Message with multiple indicators| Multiple indicators and combined risk displayed| Passed
9| Message with no suspicious indicators| Low risk and no indicators displayed| Passed
10| Multiple URL analysis | Each submitted URL is analysed separately and its result is displayed.| Passed
11| Combined message and URL analysis | Message indicators are detected, URLs are extracted, and individual URL analysis is displayed.| Passed


Testing Notes

- Loading and result display were checked for message analysis.
- Extracted URLs and individual URL analysis were checked.
- Empty and invalid inputs were tested.
- Multiple warning indicators were checked.
- Results are based on the nine tested scenarios and do not guarantee detection of every scam.
- Multiple URLs were submitted and analysed individually.
- Combined Detector results were checked for message indicators, extracted URLs, and individual URL    risk  assessments.


Limitations

- Detection is based on predefined rules and indicators.
- New or sophisticated scam patterns may not be detected.
- A low risk score does not guarantee that a message or URL is safe.
- Users should independently verify suspicious messages and websites.

Safety Recommendations

- Never share OTPs, passwords, or banking credentials.
- Verify the sender before responding to urgent requests.
- Avoid clicking suspicious links.
- Download applications only from trusted sources.
- Contact official organizations through verified channels when in doubt.