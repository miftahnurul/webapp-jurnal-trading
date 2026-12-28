import json
import math
import mimetypes
import sqlite3
import sys
import webbrowser
from contextlib import closing
from datetime import date, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import uuid4

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
DB = ROOT / "data" / "jurnal.sqlite3"


def initial():
    return dict(version=0, account=dict(label="", capital=None), days={}, trades={})


def read(db):
    row = db.execute("SELECT content FROM journal WHERE id=1").fetchone()
    return json.loads(row[0]) if row else initial()


def number(value, minimum=-10**12, integer=True):
    if type(value) not in (int, float) or not math.isfinite(value) or not minimum <= value <= 10**12:
        raise ValueError
    if integer and not isinstance(value, int):
        raise ValueError
    return value


def update(data, request):
    action = request["action"]
    item = request["item"]

    def field(name, limit=8000):
        value = item[name].strip()
        if len(value) > limit:
            raise ValueError
        return value

    if action == "account":
        capital = item["capital"]
        data["account"] = dict(label=field("label", 80), capital=None if capital is None else number(capital, 0))
        return

    key = request.get("id")
    if key and key not in data["trades"]:
        raise ValueError
    if action == "delete" and key:
        del data["trades"][key]
        return
    day = date.fromisoformat(item["date"]).isoformat()
    if action == "day":
        start = item["start"]
        note = field("note")
        if start is None and not note:
            data["days"].pop(day, None)
        else:
            data["days"][day] = dict(start=None if start is None else number(start), note=note)
        return
    if action != "trade" or item["side"] not in ("BUY", "SELL") or item["status"] not in ("Open", "TP", "SL", "Manual"):
        raise ValueError
    trade = dict(date=day, symbol=field("symbol", 32).upper(), side=item["side"],
                 status=item["status"], ticket=field("ticket", 80), reason=field("reason"),
                 mistake=field("mistake"), review=field("review"))
    if not trade["symbol"]:
        raise ValueError
    if trade["status"] == "Open":
        item.update(exit=None, closed="")
    for name in ("lot", "entry", "sl", "tp", "exit"):
        val = item[name]
        trade[name] = None if val is None else number(val, 0, False)
    if not trade["lot"] or not trade["entry"]:
        raise ValueError
    for name in ("opened", "closed"):
        trade[name] = time.fromisoformat(item[name]).strftime("%H:%M") if item[name] else ""
    if trade["status"] == "Open":
        trade.update(exit=None, closed="", pnl=None)
    else:
        trade["pnl"] = number(item["pnl"])
    data["trades"][key or uuid4().hex] = trade


class Handler(BaseHTTPRequestHandler):
    def allowed(self):
        port = self.server.server_port
        host = self.headers.get("Host")
        return host in (f"127.0.0.1:{port}", f"localhost:{port}") and self.headers.get("Origin", "http://" + host) == "http://" + host

    def send(self, obj, status=200, mime="application/json"):
        body = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store" if mime == "application/json" else "no-cache")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.allowed():
            return self.send({}, 403)
        if self.path == "/api":
            with closing(sqlite3.connect(self.server.database)) as db:
                return self.send(read(db))
        path = (PUBLIC / ("index.html" if self.path == "/" else self.path[1:])).resolve()
        if not path.is_relative_to(PUBLIC) or not path.is_file():
            return self.send({}, 404)
        self.send(path.read_bytes(), mime=mimetypes.guess_type(path)[0] or "application/octet-stream")

    def do_POST(self):
        if not self.allowed() or self.path != "/api" or self.headers.get_content_type() != "application/json":
            return self.send({}, 403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 500000:
                raise ValueError
            request = json.loads(self.rfile.read(size))
            with closing(sqlite3.connect(self.server.database)) as db, db:
                db.execute("BEGIN IMMEDIATE")
                data = read(db)
                if request["version"] != data["version"]:
                    return self.send({}, 409)
                update(data, request)
                data["version"] += 1
                db.execute("INSERT OR REPLACE INTO journal VALUES(1, ?)", (json.dumps(data),))
            self.send(data)
        except (ValueError, KeyError, AttributeError, TypeError, OverflowError):
            self.send({}, 400)
        except sqlite3.Error:
            self.send({}, 500)


def serve(database=DB, port=8765):
    database.parent.mkdir(exist_ok=True, parents=True)
    with closing(sqlite3.connect(database)) as db:
        db.execute("CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY, content TEXT NOT NULL)")
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.database = database
    return server


if __name__ == "__main__":
    url = "http://127.0.0.1:8765/"
    try:
        server = serve()
    except OSError as error:
        if "--open" not in sys.argv or error.errno not in (10048, 98):
            raise
        webbrowser.open(url)
    else:
        print(url, flush=True)
        if "--open" in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
