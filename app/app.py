from flask import Flask, render_template, request

from app.detector import analyze_message
from app.url_analyzer import analyze_url

app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/check-message", methods=["POST"])
def check_message():
    message = request.form.get("message", "").strip()

    if not message:
        return render_template(
            "index.html",
            error="Please enter a message to analyze."
        )

    result = analyze_message(message)

    return render_template(
        "index.html",
        message_result=result
    )

@app.route("/check-url", methods=["POST"])
def check_url():
    url = request.form.get("url", "").strip()

    if not url:
        return render_template(
            "index.html",
            error="Please enter a URL to analyze."
        )

    result = analyze_url(url)

    return render_template(
        "index.html",
        url_result=result
    )

if __name__ == "__main__":
    app.run(debug=True)