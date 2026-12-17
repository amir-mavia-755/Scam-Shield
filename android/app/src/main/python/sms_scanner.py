"""Checks one incoming SMS for SmsReceiver.

Only the message detector is imported here (pure Python, ~0.3 s). The APK scanner and Flask
are not loaded, so this stays quick even when the app isn't open.
"""

import json


def scan(text):
    from app.combined_detector import analyze_combined

    return json.dumps(analyze_combined(str(text)[:5000]))
