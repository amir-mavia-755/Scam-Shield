"""App-style interface for the Android build of ScamShield.

The website's look (header, hero, long scrolling page) suits a browser; on a phone the app uses
this interface instead: app bar, bottom tabs, full-screen results and a history of checks.
It is served at /m/ and calls the same /analyze-* endpoints as the website, so the detection
code is shared and nothing about the website changes.
"""

import os

from flask import Blueprint, current_app, render_template

bp = Blueprint(
    "mobile",
    __name__,
    url_prefix="/m",
    template_folder="templates",
    static_folder="static",
)

TEAM = [
    {
        "slug": "amir",
        "name": "Amir Mavia",
        "role": "Backend & Frontend Developer",
        "desc": "Contributed to the development of ScamShield's backend detection modules and application "
                "interface. Worked on implementing core detection logic, integrating different components, "
                "and improving the overall functionality and usability of the application.",
    },
    {
        "slug": "ahmed",
        "name": "Ahmed Junaid",
        "role": "Backend & Frontend Developer",
        "desc": "Contributed to cybersecurity detection mechanisms, including suspicious keyword "
                "identification, risk analysis, and APK static analysis. Also participated in application "
                "integration, interface improvements, and ensuring that detection results are presented "
                "clearly to users.",
    },
    {
        "slug": "ayesha",
        "name": "Ayesha Kousar",
        "role": "Frontend & Backend Developer",
        "desc": "Contributed to the design and development of the ScamShield user interface using HTML, CSS, "
                "and JavaScript. Also worked on Flask integration, connecting frontend components with "
                "backend detection functionality, and improving the presentation of analysis results.",
    },
    {
        "slug": "kajal",
        "name": "Kajal Kumari",
        "role": "Backend & Frontend Developer",
        "desc": "Contributed to backend functionality, cybersecurity research, and testing of the detection "
                "modules. Also participated in frontend improvements, validating application responses, "
                "identifying issues, and ensuring consistent functionality across the system.",
    },
]


@bp.route("/")
def home():
    # A developer's photo shows up automatically once app/static/img/team/<slug>.jpg exists.
    team = []
    for person in TEAM:
        photo = os.path.join(current_app.static_folder, "img", "team", person["slug"] + ".jpg")
        initials = "".join(part[0] for part in person["name"].split()[:2])
        team.append(dict(person, has_photo=os.path.exists(photo), initials=initials))
    return render_template("mobile/app.html", team=team)
