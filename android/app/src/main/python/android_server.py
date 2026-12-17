"""Runs the ScamShield Flask app inside the Android app.

The server listens on 127.0.0.1 only (never reachable from other devices) on a free
port picked at start-up; MainActivity points its WebView at the returned port.

The phone shows the app-style interface at /m/ (package `mobile_ui`). The website's own
pages are still served at /, and both use the same /analyze-* endpoints.

To preview the app interface on a PC, run from the repo root:
    python android/app/src/main/python/android_server.py 5001
then open http://127.0.0.1:5001/m/ in a phone-sized browser window.
"""

import sys
import threading

_server = None
_lock = threading.Lock()


def _quiet_logging():
    # androguard logs every parsing step through loguru; on a phone that is slow and noisy.
    try:
        from loguru import logger

        logger.remove()
        logger.add(sys.stderr, level="ERROR")
    except Exception:
        pass


def create_app():
    from app.app import app as flask_app
    from mobile_ui import bp

    if "mobile" not in flask_app.blueprints:
        flask_app.register_blueprint(bp)
    return flask_app


def start(port=0):
    """Start the server once and return its port (safe to call again)."""
    global _server
    with _lock:
        if _server is not None:
            return _server.server_port

        _quiet_logging()

        from werkzeug.serving import make_server

        _server = make_server("127.0.0.1", int(port), create_app(), threaded=True)
        thread = threading.Thread(target=_server.serve_forever, name="scamshield-server", daemon=True)
        thread.start()
        return _server.server_port


if __name__ == "__main__":
    import os
    import time

    here = os.path.dirname(os.path.abspath(__file__))
    repo_root = os.path.abspath(os.path.join(here, "..", "..", "..", "..", ".."))
    sys.path[:0] = [here, repo_root]
    port = start(int(sys.argv[1]) if len(sys.argv) > 1 else 5001)
    print(f"ScamShield app preview: http://127.0.0.1:{port}/m/", flush=True)
    while True:
        time.sleep(3600)
