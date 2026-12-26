"""
Standalone Python HTTP API server for OM DEVELOPED Red Ball / Green Ball game.
Can be run independently on any Python 3.10+ host (Render, Railway, Fly.io, VPS).

Usage:
    export RED_GREEN_HMAC_SECRET="your-random-secret"
    export PORT=5001
    python3 app.py
"""

from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from red_green_engine import generate_round_result


class RedGreenHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, body: dict) -> None:
        raw = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        if self.path == "/health":
            self._send_json(200, {"ok": True, "service": "om-developed-red-green-python"})
            return
        self._send_json(404, {"ok": False, "error": "Not found"})

    def do_POST(self) -> None:
        if self.path != "/play":
            self._send_json(404, {"ok": False, "error": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 4096:
                raise ValueError("Invalid request body length")
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            secret = os.environ.get("RED_GREEN_HMAC_SECRET") or None
            result = generate_round_result(
                prediction=data.get("prediction", ""),
                stake=data.get("stake", 0),
                server_seed=secret,
                round_nonce=data.get("nonce"),
            )
            self._send_json(200, {"ok": True, "data": result})
        except ValueError as err:
            self._send_json(400, {"ok": False, "error": str(err)})
        except Exception:
            self._send_json(500, {"ok": False, "error": "Internal engine error"})

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return


def run() -> None:
    port = int(os.environ.get("PORT", "5001"))
    server = HTTPServer(("0.0.0.0", port), RedGreenHandler)
    print(f"OM DEVELOPED Python Red/Green Engine running on port {port}")
    server.serve_forever()


if __name__ == "__main__":
    run()
