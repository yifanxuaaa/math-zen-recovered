#!/usr/bin/env python3
"""Local dev mode for Math Zen.

    python3 dev.py        ->  http://127.0.0.1:8765/

Serves the site exactly as a static host would, plus one thing a static host
cannot do: saving the thoughts and comments you write on an article page.
They are stored next to the page as comments.json, which the published site
reads but can never change.
"""
import json
import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get("PORT", "8765"))
PAGE = re.compile(r"^/(papers|notes)/[a-z0-9-]+/$")
KINDS = {"thought", "comment"}
MAX_BYTES = 1_000_000


def clean(comments):
    """Keep only well-formed entries: {section: [{id, kind, text, updated}]}."""
    if not isinstance(comments, dict):
        raise ValueError("comments must be an object")
    out = {}
    for section, entries in comments.items():
        if not isinstance(section, str) or not isinstance(entries, list):
            raise ValueError("each section must map to a list")
        kept = []
        for entry in entries:
            if not isinstance(entry, dict) or entry.get("kind") not in KINDS:
                raise ValueError("each entry needs a kind of 'thought' or 'comment'")
            text = entry.get("text")
            if not isinstance(text, str) or not text.strip():
                continue
            kept.append({
                "id": str(entry.get("id", ""))[:64],
                "kind": entry["kind"],
                "text": text.strip(),
                "updated": str(entry.get("updated", ""))[:32],
            })
        if kept:
            out[section[:200]] = kept
    return out


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # always show the latest edit
        super().end_headers()

    def reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/__dev/ping":
            return self.reply(200, {"dev": True})
        super().do_GET()

    def do_POST(self):
        if self.path != "/__dev/comments":
            return self.reply(404, {"error": "not found"})
        # Only this site, opened from this machine, may write.
        host = self.headers.get("Host", "")
        if host.split(":")[0] not in ("127.0.0.1", "localhost") or self.headers.get("Origin") != f"http://{host}":
            return self.reply(403, {"error": "local requests only"})
        if not self.headers.get("Content-Type", "").startswith("application/json"):
            return self.reply(415, {"error": "send JSON"})
        length = int(self.headers.get("Content-Length") or 0)
        if not 0 < length <= MAX_BYTES:
            return self.reply(413, {"error": "too large"})
        try:
            body = json.loads(self.rfile.read(length))
            page = body["page"]
            if not isinstance(page, str) or not PAGE.match(page):
                raise ValueError("comments can only be saved on a paper or note page")
            folder = ROOT / page.strip("/")
            if not (folder / "index.html").is_file():
                raise ValueError("no such page")
            comments = clean(body["comments"])
        except (KeyError, ValueError, json.JSONDecodeError) as error:
            return self.reply(400, {"error": str(error)})
        tmp = folder / "comments.json.tmp"
        tmp.write_text(json.dumps(comments, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        tmp.replace(folder / "comments.json")
        self.reply(200, {"saved": sum(len(v) for v in comments.values())})


if __name__ == "__main__":
    print(f"Math Zen dev mode: http://127.0.0.1:{PORT}/  (thoughts and comments are saved to comments.json)")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
