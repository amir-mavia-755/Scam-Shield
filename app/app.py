import os
import re
import tempfile
from flask import Flask, jsonify, render_template, request
from app.apk_detector import analyze_apk
from app.combined_detector import analyze_combined
from app.url_detector import analyze_url as analyze_url_data

MAX_APK_SIZE_BYTES = 100 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_APK_SIZE_BYTES


def detect_scam_signs(message):
    text = message.lower()

    patterns = {
        "Urgent language": [
            r"\bact now\b",
            r"\bimmediately\b",
            r"\blast chance\b",
            r"\baccount.*suspend\w*\b",
        ],
        "Sensitive information requests": [
            r"\bshare.*otp\b",
            r"\b(send|give|provide).*password\b",
            r"\bcard details\b",
        ],
        "Suspicious payment requests": [
            r"\btransfer money\b",
            r"\bsend money\b",
            r"\bclaim.*prize\b",
            r"\bpay.*to receive\b",
        ],
        "Suspicious links": [
            r"https?://\S+",
            r"\bbit\.ly/\S+",
        ],
    }

    warnings = []

    for category, regex_list in patterns.items():
        if any(re.search(pattern, text) for pattern in regex_list):
            warnings.append(category)

    if warnings:
        risk = "Suspicious"
        advice = (
            "Verify the sender. Never share OTPs or passwords, "
            "and avoid unverified payment requests and links."
        )
    else:
        risk = "No obvious warning signs detected"
        advice = (
            "This does not guarantee the message is safe. "
            "Verify the sender and any unexpected requests."
        )

    return {
        "risk": risk,
        "warning_signs": warnings,
        "advice": advice,
    }


@app.errorhandler(413)
def file_too_large(_error):
    return jsonify({
        "success": False,
        "error": "APK file exceeds the 100 MB size limit."
    }), 413


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/analyze-message", methods=["POST"])
def analyze_message():
    data = request.get_json(silent=True) or {}
    message = data.get("message", "")

    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "error": "Please enter a message to analyze."
        }), 400

    if len(message) > 5000:
        return jsonify({
            "error": "Message must be 5000 characters or fewer."
        }), 400

    result = analyze_combined(message)
    return jsonify(result)


@app.route("/analyze-url", methods=["POST"])
def analyze_url():
    data = request.get_json(silent=True) or {}
    url = data.get("url", "")

    if not isinstance(url, str) or not url.strip():
        return jsonify({
            "error": "Please enter a website URL."
        }), 400

    url = url.strip()

    if len(url) > 2048:
        return jsonify({
            "error": "URL is too long."
        }), 400

    if any(char.isspace() for char in url):
        return jsonify({
            "error": "Please enter a valid URL."
        }), 400

    try:
        result = analyze_url_data(url)
        return jsonify(result)

    except ValueError as error:
        return jsonify({
            "error": str(error)
        }), 400


@app.route("/analyze-apk", methods=["POST"])
def analyze_apk_route():
    """Analyze an uploaded APK file statically and delete the temporary copy."""
    uploaded_file = request.files.get("file")

    if uploaded_file is None or not uploaded_file.filename or not uploaded_file.filename.strip():
        return jsonify({
            "success": False,
            "error": "Please select an APK file to scan."
        }), 400

    filename = uploaded_file.filename.strip()
    if not filename.lower().endswith(".apk"):
        return jsonify({
            "success": False,
            "error": "Please upload a valid .apk file."
        }), 400

    temp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".apk", delete=False) as temp_file:
            temp_path = temp_file.name

        uploaded_file.save(temp_path)
        result = analyze_apk(temp_path)
        status_code = 200 if result.get("success") else 400
        return jsonify(result), status_code
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
