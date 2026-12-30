"""New Dawn — The Boy With Nothing (Flask server with accounts + leaderboard)."""

import math
import os
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timezone

from flask import Flask, Response, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
GAME_HTML = "index.html"
# 运行时数据目录：线上代码目录会被替换，SQLite 必须落在 DATA_DIR
DATA_DIR = os.environ.get("DATA_DIR") or os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)
DB_PATH = os.environ.get("NEWDAWN_DB", os.path.join(DATA_DIR, "newdawn.db"))


def migrate_legacy():
    """旧版把 newdawn.db 放在代码目录，首次启动搬到 DATA_DIR。"""
    legacy = os.path.join(BASE_DIR, "newdawn.db")
    if os.path.exists(legacy) and not os.path.exists(DB_PATH):
        try:
            os.replace(legacy, DB_PATH)
        except OSError:
            with open(legacy, "rb") as src, open(DB_PATH, "wb") as dst:
                dst.write(src.read())


migrate_legacy()
USERNAME_RE = re.compile(r"^[A-Za-z0-9_]{3,20}$")
USER_BADGES = {
    "oscar": "Admin 🔧",
    "houltontop": "Co-Owner",
}

app = Flask(__name__, static_folder=None)
app.secret_key = os.environ.get("SECRET_KEY", "newdawn-local-dev-secret-change-me")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
)


# --------------------------------------------------------------------------
# Database helpers
# --------------------------------------------------------------------------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with closing(get_db()) as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                seconds REAL NOT NULL,
                dawnlights INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_runs_user_time ON runs(user_id, seconds);
            """
        )
        # Extra guarantee for older databases created before the UNIQUE column rule.
        try:
            db.execute(
                "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_unique "
                "ON users(username COLLATE NOCASE)"
            )
        except sqlite3.IntegrityError:
            app.logger.warning("Could not add case-insensitive username index: duplicate usernames exist.")
        db.commit()


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def format_time(seconds):
    total = max(0, int(round(float(seconds))))
    hours, rem = divmod(total, 3600)
    minutes, secs = divmod(rem, 60)
    if hours:
        return f"{hours}:{minutes:02d}:{secs:02d}"
    return f"{minutes}:{secs:02d}"


def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    with closing(get_db()) as db:
        row = db.execute(
            "SELECT id, username, created_at FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    if not row:
        session.clear()
        return None
    return dict(row)


def best_for_user(user_id):
    with closing(get_db()) as db:
        row = db.execute(
            """
            SELECT seconds, dawnlights, completed_at
            FROM runs
            WHERE user_id = ?
            ORDER BY seconds ASC, id ASC
            LIMIT 1
            """,
            (user_id,),
        ).fetchone()
    if not row:
        return None
    return {
        "seconds": round(float(row["seconds"]), 2),
        "time": format_time(row["seconds"]),
        "dawnlights": int(row["dawnlights"]),
        "completed_at": row["completed_at"],
    }


def leaderboard_data(me_id=None):
    """Return the top 50 fastest accounts plus the current user's best rank."""
    with closing(get_db()) as db:
        rows = db.execute(
            """
            SELECT u.id AS user_id, u.username, r.seconds, r.dawnlights, r.completed_at
            FROM runs r
            JOIN users u ON u.id = r.user_id
            WHERE r.id = (
                SELECT r2.id
                FROM runs r2
                WHERE r2.user_id = r.user_id
                ORDER BY r2.seconds ASC, r2.id ASC
                LIMIT 1
            )
            ORDER BY r.seconds ASC, r.completed_at ASC, u.username COLLATE NOCASE ASC
            """
        ).fetchall()

    entries = []
    me = None
    for index, row in enumerate(rows, start=1):
        badge = USER_BADGES.get(row["username"].lower())
        entry = {
            "rank": index,
            "username": row["username"],
            "seconds": round(float(row["seconds"]), 2),
            "time": format_time(row["seconds"]),
            "dawnlights": int(row["dawnlights"]),
            "completed_at": row["completed_at"],
            "is_me": me_id is not None and row["user_id"] == me_id,
            "is_admin": badge == "Admin 🔧",
            "badge": badge,
        }
        if me_id is not None and row["user_id"] == me_id:
            me = dict(entry)
        if len(entries) < 50:
            entries.append(entry)
    return entries, me


def user_payload(user, best=None):
    return {
        "authenticated": True,
        "user": {"username": user["username"], "created_at": user["created_at"]},
        "best": best,
    }


# --------------------------------------------------------------------------
# Pages and static files
# --------------------------------------------------------------------------

@app.get("/healthz")
def healthz():
    """部署探活接口：不查库、不校验登录。"""
    return "ok", 200


@app.route("/")
def index():
    return send_from_directory(STATIC_DIR, GAME_HTML)


@app.route("/style.css")
def style():
    return send_from_directory(STATIC_DIR, "style.css")


@app.route("/script.js")
def script():
    return send_from_directory(STATIC_DIR, "script.js")


@app.route("/assets/<path:filename>")
def assets(filename):
    return send_from_directory(os.path.join(STATIC_DIR, "assets"), filename)


@app.route("/favicon.ico")
def favicon():
    return Response(status=204)


# --------------------------------------------------------------------------
# Account API
# --------------------------------------------------------------------------

@app.route("/api/me", methods=["GET"])
def api_me():
    user = current_user()
    if not user:
        return jsonify({"authenticated": False, "user": None, "best": None})
    return jsonify(user_payload(user, best_for_user(user["id"])))


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "")

    if not USERNAME_RE.fullmatch(username):
        return jsonify({"error": "Username must be 3–20 letters, numbers, or underscores."}), 400
    if len(password) < 4:
        return jsonify({"error": "Password must be at least 4 characters."}), 400
    if len(password) > 128:
        return jsonify({"error": "Password is too long."}), 400

    created_at = now_iso()
    with closing(get_db()) as db:
        existing = db.execute(
            "SELECT 1 FROM users WHERE username = ? COLLATE NOCASE",
            (username,),
        ).fetchone()
        if existing:
            return jsonify({"error": "That username is already taken. Please choose another one."}), 409
        try:
            cursor = db.execute(
                "INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)",
                (username, generate_password_hash(password), created_at),
            )
            db.commit()
        except sqlite3.IntegrityError:
            return jsonify({"error": "That username is already taken. Please choose another one."}), 409
        user_id = cursor.lastrowid

    session.clear()
    session["user_id"] = user_id
    return jsonify(user_payload({"username": username, "created_at": created_at}, None)), 201


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "")

    if not username or not password:
        return jsonify({"error": "Enter your username and password."}), 400

    with closing(get_db()) as db:
        row = db.execute(
            "SELECT id, username, password_hash, created_at FROM users WHERE username = ?",
            (username,),
        ).fetchone()

    if not row or not check_password_hash(row["password_hash"], password):
        return jsonify({"error": "Incorrect username or password."}), 401

    session.clear()
    session["user_id"] = row["id"]
    user = {"id": row["id"], "username": row["username"], "created_at": row["created_at"]}
    return jsonify(user_payload(user, best_for_user(row["id"])))


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


# --------------------------------------------------------------------------
# Speedrun leaderboard API
# --------------------------------------------------------------------------

@app.route("/api/runs", methods=["POST"])
def api_submit_run():
    user = current_user()
    if not user:
        return jsonify({"error": "You must be logged in to submit a time."}), 401

    data = request.get_json(silent=True) or {}
    try:
        seconds = float(data.get("seconds"))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid completion time."}), 400
    if not math.isfinite(seconds) or seconds < 0 or seconds > 7 * 24 * 3600:
        return jsonify({"error": "Completion time is out of range."}), 400
    seconds = round(seconds, 2)

    try:
        dawnlights = int(data.get("dawnlights") or 0)
    except (TypeError, ValueError):
        dawnlights = 0
    dawnlights = max(0, min(200, dawnlights))

    completed_at = now_iso()
    with closing(get_db()) as db:
        db.execute(
            "INSERT INTO runs (user_id, seconds, dawnlights, completed_at) VALUES (?, ?, ?, ?)",
            (user["id"], seconds, dawnlights, completed_at),
        )
        db.commit()

    _, me = leaderboard_data(user["id"])
    best = me or best_for_user(user["id"])
    return jsonify(
        {
            "ok": True,
            "run": {
                "seconds": seconds,
                "time": format_time(seconds),
                "dawnlights": dawnlights,
                "completed_at": completed_at,
            },
            "best": best,
        }
    ), 201


@app.route("/api/leaderboard", methods=["GET"])
def api_leaderboard():
    user = current_user()
    entries, me = leaderboard_data(user["id"] if user else None)
    return jsonify(
        {
            "entries": entries,
            "me": me,
            "username": user["username"] if user else None,
        }
    )


init_db()


if __name__ == "__main__":
    print("本地调试请用：flask --app app run --port 5000 --host 0.0.0.0")
    print("线上启动：gunicorn app:app")
