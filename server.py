"""VEX IQ 自學網站後端。

- 學員用「名字 + 密碼」快速登入，登入後用簽章 cookie 記住這個瀏覽器（180 天）。
- 家長帳號可以看所有學員的學習進度、新增學員、重設密碼。
- 學習狀態（各技能熟練度）存成 JSON，每一次作答另外記一筆流水帳（給家長看錯題與練習時間）。
- 網站內容是公開的靜態檔；只有 /api 需要登入。
"""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from collections import defaultdict, deque
from contextlib import contextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from itsdangerous import BadSignature, URLSafeTimedSerializer

APP_DIR = Path(__file__).parent
WEB_DIR = APP_DIR / "web"
DATA_DIR = Path(os.environ.get("DATA_DIR", str(APP_DIR / "data")))
DATA_DIR.mkdir(parents=True, exist_ok=True)
PHOTOS_DIR = DATA_DIR / "photos"
PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
PHOTO_RE = re.compile(r"^(\d+)_[0-9a-f]{16}\.jpg$")
PHOTO_MAX_BYTES = 450000
PHOTO_LIMIT = 200
DB_PATH = DATA_DIR / "vexiq.sqlite"
COOKIE = "vexiq_session"
COOKIE_MAX_AGE = 180 * 24 * 3600
MAX_BODY = 600000
NOTE_MAX = 500000
NOTE_LIMIT = 300
NOTE_KINDS = {"goal", "brainstorm", "matrix", "sketch", "test", "program", "reflect", "skills", "interview"}
NAME_RE = re.compile(r"^[\w一-鿿\-]{1,20}$")
TRUST_CF_IP = os.environ.get("TRUST_CF_IP", "").lower() in ("1", "true", "yes")
CSP = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "font-src 'self'; "
    "connect-src 'self'; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'"
)

_lock = threading.Lock()


def _key() -> str:
    p = DATA_DIR / "session.key"
    if not p.exists():
        fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(secrets.token_hex(32))
    return p.read_text().strip()


SER = URLSafeTimedSerializer(_key(), salt="vexiq-session")


@contextmanager
def db():
    c = sqlite3.connect(DB_PATH, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        with c:
            yield c
    finally:
        c.close()


def pbkdf2(pw: str, salt_hex: str, iters: int) -> str:
    return hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt_hex), iters).hex()


def make_hash(pw: str):
    salt = secrets.token_hex(16)
    iters = 200000
    return salt, pbkdf2(pw, salt, iters), iters


def init_db():
    with _lock, db() as c:
        c.execute("PRAGMA journal_mode=WAL")
        c.execute(
            """CREATE TABLE IF NOT EXISTS users(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE, display TEXT, role TEXT,
                salt TEXT, hash TEXT, iters INTEGER, ver INTEGER DEFAULT 1,
                state TEXT DEFAULT '{}', created REAL)"""
        )
        c.execute(
            """CREATE TABLE IF NOT EXISTS answers(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                uid INTEGER, ts REAL, qid TEXT, skill TEXT, level INTEGER,
                correct INTEGER, choice TEXT, tag TEXT, ms INTEGER, mode TEXT)"""
        )
        c.execute("CREATE INDEX IF NOT EXISTS idx_answers_uid_ts ON answers(uid, ts)")
        c.execute(
            """CREATE TABLE IF NOT EXISTS notes(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                uid INTEGER, kind TEXT, title TEXT, data TEXT,
                created REAL, updated REAL, fb TEXT DEFAULT '', fb_ts REAL DEFAULT 0, fb_seen INTEGER DEFAULT 1)"""
        )
        c.execute("CREATE INDEX IF NOT EXISTS idx_notes_uid ON notes(uid, updated)")
        c.execute("CREATE TABLE IF NOT EXISTS coach_links(coach_id INTEGER, learner_id INTEGER, PRIMARY KEY(coach_id, learner_id))")
        c.execute(
            """CREATE TABLE IF NOT EXISTS qflags(
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                qid TEXT, comment TEXT, ts REAL, status TEXT DEFAULT 'open')"""
        )
        try:  # 遷移：回報者名稱
            c.execute("ALTER TABLE qflags ADD COLUMN by_name TEXT DEFAULT ''")
        except sqlite3.OperationalError:
            pass
        try:  # 遷移：是否已自行改過密碼（0＝還在用初始密碼）
            c.execute("ALTER TABLE users ADD COLUMN pw_changed INTEGER DEFAULT 0")
        except sqlite3.OperationalError:
            pass
        seed_path = APP_DIR / "seed_users.json"
        if seed_path.exists():
            for n, v in json.loads(seed_path.read_text()).items():
                if not c.execute("SELECT 1 FROM users WHERE name=?", (n,)).fetchone():
                    c.execute(
                        "INSERT INTO users(name,display,role,salt,hash,iters,created) VALUES(?,?,?,?,?,?,?)",
                        (n, v.get("display", n), v["role"], v["salt"], v["hash"], v["iters"], time.time()),
                    )


init_db()

# ---------- 登入與改密碼失敗限流（單一 worker，放記憶體） ----------
_fails = defaultdict(deque)
FAIL_LIMIT, FAIL_WINDOW, FAIL_MAX_KEYS = 6, 600, 4096


def client_ip(req: Request) -> str:
    if TRUST_CF_IP:
        cf = req.headers.get("cf-connecting-ip")
        if cf:
            return cf.strip()
    return req.client.host if req.client else "?"


def _prune_fails(now: float):
    if len(_fails) <= FAIL_MAX_KEYS:
        return
    dead = [k for k, q in _fails.items() if not q or now - q[-1] > FAIL_WINDOW]
    for k in dead:
        _fails.pop(k, None)
    while len(_fails) > FAIL_MAX_KEYS:
        _fails.pop(next(iter(_fails)), None)


def too_many(key: str, limit: int = FAIL_LIMIT) -> bool:
    q = _fails.get(key)
    if not q:
        return False
    now = time.time()
    while q and now - q[0] > FAIL_WINDOW:
        q.popleft()
    if not q:
        _fails.pop(key, None)
        return False
    return len(q) >= limit


def record_fail(key: str):
    now = time.time()
    _prune_fails(now)
    _fails[key].append(now)


def is_https(req: Request) -> bool:
    return req.url.scheme == "https" or req.headers.get("x-forwarded-proto") == "https"


def _int_or(v, default=0):
    try:
        return int(v) if v is not None and v != "" else default
    except (ValueError, TypeError):
        return default


def err(msg: str, code: int = 400):
    return JSONResponse({"error": msg}, status_code=code)


def current_user(req: Request):
    tok = req.cookies.get(COOKIE)
    if not tok:
        return None
    try:
        d = SER.loads(tok, max_age=COOKIE_MAX_AGE)
    except BadSignature:
        return None
    with db() as c:
        row = c.execute("SELECT * FROM users WHERE id=?", (d.get("u"),)).fetchone()
    if not row or row["ver"] != d.get("v"):
        return None
    return row


async def body_json(req: Request):
    cl = req.headers.get("content-length")
    if cl is not None:
        try:
            if int(cl) > MAX_BODY:
                return None
        except ValueError:
            return None
    buf = bytearray()
    async for chunk in req.stream():
        buf.extend(chunk)
        if len(buf) > MAX_BODY:
            return None
    try:
        d = json.loads(bytes(buf) or b"{}")
    except ValueError:
        return None
    return d if isinstance(d, dict) else None


def _version_info() -> dict:
    p = WEB_DIR / "version.json"
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method in ("POST", "PUT", "DELETE") and "application/json" not in request.headers.get("content-type", ""):
        return err("bad content-type", 415)
    resp = await call_next(request)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Content-Security-Policy"] = CSP
    resp.headers["Referrer-Policy"] = "same-origin"
    resp.headers["X-Robots-Tag"] = "noindex, nofollow"  # 孩子的學習網站，不要被搜尋引擎收錄
    if request.url.path.startswith("/api"):
        resp.headers["Cache-Control"] = "no-store"
    else:
        # 網頁、JS、CSS 每次都向伺服器確認有沒有更新（沒更新就回 304，很便宜），避免升版後瀏覽器還在跑舊的程式
        resp.headers.setdefault("Cache-Control", "no-cache")
    return resp


def pub_user(r):
    return {"id": r["id"], "name": r["name"], "display": r["display"], "role": r["role"]}


@app.get("/healthz")
def healthz():
    v = _version_info()
    return {"ok": True, "version": v.get("version"), "commit": v.get("commit_short"), "built": v.get("built_at")}


@app.get("/robots.txt")
def robots():
    return Response("User-agent: *\nDisallow: /\n", media_type="text/plain")


@app.post("/api/login")
async def login(request: Request):
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    name = str(d.get("name", "")).strip()
    pw = str(d.get("pw", ""))
    key = f"{client_ip(request)}|{name}"
    acct_key = f"acct|{name}"
    if too_many(key) or too_many(acct_key, 25):
        return err("嘗試太多次，請 10 分鐘後再試", 429)
    with db() as c:
        row = c.execute("SELECT * FROM users WHERE name=?", (name,)).fetchone()
    ok = False
    if row:
        ok = hmac.compare_digest(pbkdf2(pw, row["salt"], row["iters"]), row["hash"])
    else:
        pbkdf2(pw, "00" * 16, 200000)  # 同樣花時間，避免猜出哪些名字存在
    if not ok:
        record_fail(key)
        record_fail(acct_key)
        return err("名字或密碼不對", 401)
    resp = JSONResponse(pub_user(row))
    resp.set_cookie(
        COOKIE,
        SER.dumps({"u": row["id"], "v": row["ver"]}),
        max_age=COOKIE_MAX_AGE,
        httponly=True,
        samesite="lax",
        secure=is_https(request),
    )
    return resp


@app.post("/api/logout")
async def logout():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE)
    return resp


@app.get("/api/me")
def me(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    out = pub_user(u)
    out["state"] = json.loads(u["state"] or "{}")
    out["pw_initial"] = not u["pw_changed"]
    return out


@app.post("/api/password")
async def change_password(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    key = f"pw|{client_ip(request)}|{u['id']}"
    if too_many(key):
        return err("嘗試太多次，請 10 分鐘後再試", 429)
    old, new = str(d.get("old", "")), str(d.get("new", ""))
    # 自己改密碼：不設複雜度規則，習慣用什麼都可以（只要不是空的、不超過 64 字）
    if len(new) < 1 or len(new) > 64:
        return err("新密碼不能是空的（最多 64 個字）")
    if not hmac.compare_digest(pbkdf2(old, u["salt"], u["iters"]), u["hash"]):
        record_fail(key)
        return err("舊密碼不對", 401)
    salt, h, it = make_hash(new)
    with _lock, db() as c:
        c.execute("UPDATE users SET salt=?,hash=?,iters=?,ver=ver+1,pw_changed=1 WHERE id=?", (salt, h, it, u["id"]))
        row = c.execute("SELECT * FROM users WHERE id=?", (u["id"],)).fetchone()
    resp = JSONResponse({"ok": True})
    resp.set_cookie(
        COOKIE,
        SER.dumps({"u": row["id"], "v": row["ver"]}),
        max_age=COOKIE_MAX_AGE,
        httponly=True,
        samesite="lax",
        secure=is_https(request),
    )
    return resp


def trim_state(s):
    if not isinstance(s, dict):
        return None
    raw = json.dumps(s, ensure_ascii=False)
    if len(raw) < 95000:
        return raw
    # 自動精簡過舊的每日活動明細與錯題清單，避免默默丟棄進度
    s = dict(s)
    if isinstance(s.get("act"), dict) and len(s["act"]) > 21:
        ks = sorted(s["act"].keys())[-21:]
        s["act"] = {k: s["act"][k] for k in ks}
    if isinstance(s.get("days"), dict) and len(s["days"]) > 180:
        ks = sorted(s["days"].keys())[-180:]
        s["days"] = {k: s["days"][k] for k in ks}
    if isinstance(s.get("wrongPool"), list) and len(s["wrongPool"]) > 40:
        s["wrongPool"] = s["wrongPool"][-40:]
    raw = json.dumps(s, ensure_ascii=False)
    return raw if len(raw) < 100000 else False


def valid_state(s):
    return isinstance(s, dict) and len(json.dumps(s)) < 100000


@app.post("/api/answer")
async def post_answer(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    if u["role"] != "learner":
        return err("只有學員帳號會記錄作答", 403)
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    state = d.get("state")
    state_json = trim_state(state) if state is not None else None
    if state_json is False:
        return err("進度資料過大（超過 100KB），請聯絡家長整理", 413)
    with _lock, db() as c:
        if d.get("qid"):
            c.execute(
                "INSERT INTO answers(uid,ts,qid,skill,level,correct,choice,tag,ms,mode) VALUES(?,?,?,?,?,?,?,?,?,?)",
                (
                    u["id"],
                    time.time(),
                    str(d.get("qid"))[:20],
                    str(d.get("skill", ""))[:10],
                    _int_or(d.get("level"), 0),
                    1 if d.get("correct") else 0,
                    str(d.get("choice", ""))[:200],
                    str(d.get("tag") or "")[:30],
                    max(0, min(_int_or(d.get("ms"), 0), 180000)),
                    str(d.get("mode", ""))[:12],
                ),
            )
        if isinstance(state_json, str):
            c.execute("UPDATE users SET state=? WHERE id=?", (state_json, u["id"]))
    return {"ok": True}


# ---------- 工程筆記 ----------
def note_row(r, full=True):
    d = {"id": r["id"], "kind": r["kind"], "title": r["title"], "created": r["created"], "updated": r["updated"],
         "fb": r["fb"] or "", "fb_ts": r["fb_ts"] or 0, "fb_seen": r["fb_seen"]}
    if full:
        try:
            d["data"] = json.loads(r["data"] or "{}")
        except ValueError:
            d["data"] = {}
    return d


@app.get("/api/notes")
def list_notes(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    with db() as c:
        rows = c.execute("SELECT * FROM notes WHERE uid=? ORDER BY updated DESC LIMIT 300", (u["id"],)).fetchall()
    return {"notes": [note_row(r) for r in rows]}


@app.post("/api/notes")
async def save_note(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    if u["role"] != "learner":
        return err("只有學員帳號可以寫筆記", 403)
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    kind = str(d.get("kind", ""))
    if kind not in NOTE_KINDS:
        return err("筆記類型不對")
    title = str(d.get("title", "")).strip()[:80] or "（沒有標題）"
    data = d.get("data")
    if not isinstance(data, dict):
        return err("內容格式錯誤")
    sketch = data.get("sketch")
    if sketch is not None and (not isinstance(sketch, str) or (sketch != "" and not sketch.startswith("data:image/"))):
        return err("草圖格式不正確")
    raw = json.dumps(data, ensure_ascii=False)
    if len(raw.encode("utf-8")) > NOTE_MAX:
        return err("內容太大（草圖或附檔請小於 500 KB）")
    now = time.time()
    nid = d.get("id")
    with _lock, db() as c:
        if nid is not None and nid != "":
            nid_int = _int_or(nid, -1)
            if nid_int < 0:
                return err("找不到這則筆記", 404)
            row = c.execute("SELECT * FROM notes WHERE id=? AND uid=?", (nid_int, u["id"])).fetchone()
            if not row:
                return err("找不到這則筆記", 404)
            c.execute("UPDATE notes SET kind=?,title=?,data=?,updated=? WHERE id=?", (kind, title, raw, now, row["id"]))
            return {"ok": True, "id": row["id"]}
        n = c.execute("SELECT COUNT(*) FROM notes WHERE uid=?", (u["id"],)).fetchone()[0]
        if n >= NOTE_LIMIT:
            return err("筆記數量到上限了，請先刪掉一些")
        cur = c.execute(
            "INSERT INTO notes(uid,kind,title,data,created,updated) VALUES(?,?,?,?,?,?)", (u["id"], kind, title, raw, now, now)
        )
        return {"ok": True, "id": cur.lastrowid}


@app.post("/api/notes/{nid}/delete")
async def delete_note(nid: int, request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    with _lock, db() as c:
        c.execute("DELETE FROM notes WHERE id=? AND uid=?", (nid, u["id"]))
    return {"ok": True}


@app.post("/api/photos")
async def upload_photo(request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    if u["role"] == "coach":
        return err("教練帳號為唯讀，無法上傳照片", 403)
    d = await body_json(request)
    if not isinstance(d, dict) or not isinstance(d.get("data"), str):
        return err("照片格式錯誤")
    raw_url = d["data"]
    if not raw_url.startswith("data:image/jpeg;base64,"):
        return err("只支援 JPEG 照片格式")
    try:
        blob = base64.b64decode(raw_url.split(",", 1)[1], validate=True)
    except Exception:
        return err("照片編碼無效")
    if len(blob) < 100 or len(blob) > PHOTO_MAX_BYTES or not blob.startswith(b"\xff\xd8\xff"):
        return err("照片檔案太大或格式不正確（上限 450 KB）")
    with _lock:
        if len(list(PHOTOS_DIR.glob(f"{u['id']}_*.jpg"))) >= PHOTO_LIMIT:
            return err("照片數量已達上限，請先刪除舊照片")
        fname = f"{u['id']}_{secrets.token_hex(8)}.jpg"
        (PHOTOS_DIR / fname).write_bytes(blob)
    return {"ok": True, "url": f"/api/photos/{fname}"}


@app.get("/api/photos/{fname}")
def get_photo(fname: str, request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    m = PHOTO_RE.match(fname)
    if not m:
        return err("找不到照片", 404)
    owner_id = int(m.group(1))
    if u["id"] != owner_id:
        allowed = allowed_learner_ids(u) if u["role"] in ("parent", "coach") else set()
        if allowed is not None and owner_id not in allowed:
            return err("沒有權限查看這張照片", 403)
    p = PHOTOS_DIR / fname
    if not p.is_file():
        return err("找不到照片", 404)
    return FileResponse(p, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=86400"})


@app.post("/api/photos/{fname}/delete")
async def delete_photo(fname: str, request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    m = PHOTO_RE.match(fname)
    if not m:
        return err("找不到照片", 404)
    owner_id = int(m.group(1))
    if u["id"] != owner_id and u["role"] != "parent":
        return err("沒有權限刪除這張照片", 403)
    p = PHOTOS_DIR / fname
    with _lock:
        if p.is_file():
            p.unlink()
    return {"ok": True}


@app.post("/api/notes/{nid}/seen")
async def seen_note(nid: int, request: Request):
    u = current_user(request)
    if not u:
        return err("未登入", 401)
    with _lock, db() as c:
        c.execute("UPDATE notes SET fb_seen=1 WHERE id=? AND uid=?", (nid, u["id"]))
    return {"ok": True}


# ---------- 家長 ----------
def need_staff(request: Request):
    """家長或教練都可以：用在「唯讀檢視」的端點。"""
    u = current_user(request)
    if not u:
        return None, err("未登入", 401)
    if u["role"] not in ("parent", "coach"):
        return None, err("需要家長或教練帳號", 403)
    return u, None


def allowed_learner_ids(u):
    """家長＝全部（回傳 None）；教練＝被指派的學員。"""
    if u["role"] == "parent":
        return None
    with db() as c:
        return {r["learner_id"] for r in c.execute("SELECT learner_id FROM coach_links WHERE coach_id=?", (u["id"],))}


def need_parent(request: Request):
    u = current_user(request)
    if not u:
        return None, err("未登入", 401)
    if u["role"] != "parent":
        return None, err("需要家長帳號", 403)
    return u, None


def learner_summary(c, row):
    now = time.time()
    st = json.loads(row["state"] or "{}")
    a = c.execute(
        "SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok, COALESCE(MAX(ts),0) last, COALESCE(SUM(ms),0) ms FROM answers WHERE uid=?",
        (row["id"],),
    ).fetchone()
    w = c.execute(
        "SELECT COUNT(*) n, COALESCE(SUM(correct),0) ok, COALESCE(SUM(ms),0) ms FROM answers WHERE uid=? AND ts>?",
        (row["id"], now - 7 * 86400),
    ).fetchone()
    return {
        "id": row["id"],
        "name": row["name"],
        "display": row["display"],
        "state": st,
        "total": a["n"],
        "correct": a["ok"],
        "last": a["last"],
        "week_n": w["n"],
        "week_ok": w["ok"],
        "week_min": round(w["ms"] / 60000, 1),
    }


@app.get("/api/parent/overview")
def parent_overview(request: Request):
    u, e = need_staff(request)
    if e:
        return e
    ids = allowed_learner_ids(u)
    with db() as c:
        rows = c.execute("SELECT * FROM users WHERE role='learner' ORDER BY id").fetchall()
        if ids is not None:
            rows = [r for r in rows if r["id"] in ids]
        return {"learners": [learner_summary(c, r) for r in rows], "role": u["role"]}


@app.get("/api/parent/learner/{uid}")
def parent_learner(uid: int, request: Request):
    u, e = need_staff(request)
    if e:
        return e
    ids = allowed_learner_ids(u)
    if ids is not None and uid not in ids:
        return err("找不到學員", 404)
    with db() as c:
        row = c.execute("SELECT * FROM users WHERE id=? AND role='learner'", (uid,)).fetchone()
        if not row:
            return err("找不到學員", 404)
        out = learner_summary(c, row)
        out["recent"] = [
            dict(r)
            for r in c.execute(
                "SELECT ts,qid,skill,level,correct,choice,tag,ms,mode FROM answers WHERE uid=? ORDER BY ts DESC LIMIT 150",
                (uid,),
            )
        ]
        out["daily"] = [
            dict(r)
            for r in c.execute(
                """SELECT date(ts,'unixepoch','localtime') d, COUNT(*) n, SUM(correct) ok, SUM(ms) ms
                   FROM answers WHERE uid=? AND ts>? GROUP BY d ORDER BY d""",
                (uid, time.time() - 30 * 86400),
            )
        ]
        out["tags"] = [
            dict(r)
            for r in c.execute(
                """SELECT tag, COUNT(*) n FROM answers WHERE uid=? AND correct=0 AND tag!='' AND ts>?
                   GROUP BY tag ORDER BY n DESC LIMIT 8""",
                (uid, time.time() - 60 * 86400),
            )
        ]
    return out


@app.post("/api/parent/learner")
async def parent_create(request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    name = str(d.get("name", "")).strip()
    pw = str(d.get("pw", ""))
    display = str(d.get("display", "")).strip() or name
    if not NAME_RE.match(name):
        return err("登入名字要 1～20 個字（中英文、數字）")
    if len(pw) < 4 or len(pw) > 64:
        return err("密碼要 4～64 個字")
    salt, h, it = make_hash(pw)
    with _lock, db() as c:
        if c.execute("SELECT 1 FROM users WHERE name=?", (name,)).fetchone():
            return err("這個名字已經有人用了")
        c.execute(
            "INSERT INTO users(name,display,role,salt,hash,iters,created) VALUES(?,?,?,?,?,?,?)",
            (name, display[:20], "learner", salt, h, it, time.time()),
        )
    return {"ok": True}


@app.post("/api/parent/learner/{uid}/reset")
async def parent_reset_pw(uid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    pw = str((d or {}).get("pw", ""))
    if len(pw) < 4 or len(pw) > 64:
        return err("密碼要 4～64 個字")
    salt, h, it = make_hash(pw)
    with _lock, db() as c:
        n = c.execute(
            "UPDATE users SET salt=?,hash=?,iters=?,ver=ver+1,pw_changed=0 WHERE id=? AND role='learner'", (salt, h, it, uid)
        ).rowcount
    return {"ok": True} if n else err("找不到學員", 404)


@app.post("/api/parent/learner/{uid}/display")
async def parent_display(uid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    disp = str((d or {}).get("display", "")).strip()[:20]
    if not disp:
        return err("顯示名稱不能空白")
    with _lock, db() as c:
        c.execute("UPDATE users SET display=? WHERE id=? AND role='learner'", (disp, uid))
    return {"ok": True}


@app.post("/api/parent/learner/{uid}/clear")
async def parent_clear(uid: int, request: Request):
    """清掉學習進度（重新做定位測驗）。作答流水帳保留。"""
    u, e = need_parent(request)
    if e:
        return e
    with _lock, db() as c:
        c.execute("UPDATE users SET state='{}' WHERE id=? AND role='learner'", (uid,))
    return {"ok": True}


@app.get("/api/parent/learner/{uid}/notes")
def parent_notes(uid: int, request: Request):
    u, e = need_staff(request)
    if e:
        return e
    ids = allowed_learner_ids(u)
    if ids is not None and uid not in ids:
        return err("找不到學員", 404)
    with db() as c:
        rows = c.execute("SELECT * FROM notes WHERE uid=? ORDER BY updated DESC LIMIT 300", (uid,)).fetchall()
    return {"notes": [note_row(r) for r in rows]}


@app.post("/api/parent/notes/{nid}/feedback")
async def parent_feedback(nid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    text = str((d or {}).get("text", "")).strip()[:1000]
    seen = 0 if text else 1
    ts = time.time() if text else 0
    with _lock, db() as c:
        n = c.execute("UPDATE notes SET fb=?,fb_ts=?,fb_seen=? WHERE id=?", (text, ts, seen, nid)).rowcount
    return {"ok": True} if n else err("找不到筆記", 404)


@app.post("/api/parent/learner/{uid}/delete")
async def parent_delete_learner(uid: int, request: Request):
    """永久刪除學員帳號與他所有作答紀錄、筆記。前端要先二次確認。"""
    u, e = need_parent(request)
    if e:
        return e
    with _lock, db() as c:
        row = c.execute("SELECT id FROM users WHERE id=? AND role='learner'", (uid,)).fetchone()
        if not row:
            return err("找不到學員", 404)
        c.execute("DELETE FROM coach_links WHERE learner_id=?", (uid,))
        c.execute("DELETE FROM answers WHERE uid=?", (uid,))
        c.execute("DELETE FROM notes WHERE uid=?", (uid,))
        c.execute("DELETE FROM users WHERE id=?", (uid,))
        for pf in PHOTOS_DIR.glob(f"{uid}_*.jpg"):
            try:
                pf.unlink()
            except OSError:
                pass
    return {"ok": True}


# ---------- 教練帳號（唯讀）管理：只有家長 ----------
def _coach_rows(c):
    out = []
    for r in c.execute("SELECT id,name,display FROM users WHERE role='coach' ORDER BY id").fetchall():
        links = [x["learner_id"] for x in c.execute("SELECT learner_id FROM coach_links WHERE coach_id=?", (r["id"],))]
        out.append({"id": r["id"], "name": r["name"], "display": r["display"], "learner_ids": links})
    return out


def _set_links(c, cid, ids):
    c.execute("DELETE FROM coach_links WHERE coach_id=?", (cid,))
    for i in ids:
        if c.execute("SELECT 1 FROM users WHERE id=? AND role='learner'", (int(i),)).fetchone():
            c.execute("INSERT OR IGNORE INTO coach_links(coach_id,learner_id) VALUES(?,?)", (cid, int(i)))


@app.get("/api/parent/coaches")
def coaches(request: Request):
    u, e = need_parent(request)
    if e:
        return e
    with db() as c:
        return {"coaches": _coach_rows(c)}


@app.post("/api/parent/coach")
async def coach_create(request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    if d is None:
        return err("格式錯誤")
    name = str(d.get("name", "")).strip()
    pw = str(d.get("pw", ""))
    display = str(d.get("display", "")).strip() or name
    raw_ids = d.get("learner_ids")
    ids = [int(x) for x in raw_ids if str(x).isdigit()] if isinstance(raw_ids, list) else []
    if not NAME_RE.match(name):
        return err("登入名字要 1～20 個字（中英文、數字）")
    if len(pw) < 4 or len(pw) > 64:
        return err("密碼要 4～64 個字")
    salt, h, it = make_hash(pw)
    with _lock, db() as c:
        if c.execute("SELECT 1 FROM users WHERE name=?", (name,)).fetchone():
            return err("這個名字已經有人用了")
        cur = c.execute("INSERT INTO users(name,display,role,salt,hash,iters,created) VALUES(?,?,?,?,?,?,?)", (name, display[:20], "coach", salt, h, it, time.time()))
        _set_links(c, cur.lastrowid, ids)
    return {"ok": True}


@app.post("/api/parent/coach/{cid}/links")
async def coach_links(cid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    raw_ids = (d or {}).get("learner_ids")
    ids = [int(x) for x in raw_ids if str(x).isdigit()] if isinstance(raw_ids, list) else []
    with _lock, db() as c:
        if not c.execute("SELECT 1 FROM users WHERE id=? AND role='coach'", (cid,)).fetchone():
            return err("找不到教練", 404)
        _set_links(c, cid, ids)
    return {"ok": True}


@app.post("/api/parent/coach/{cid}/reset")
async def coach_reset(cid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    d = await body_json(request)
    pw = str((d or {}).get("pw", ""))
    if len(pw) < 4 or len(pw) > 64:
        return err("密碼要 4～64 個字")
    salt, h, it = make_hash(pw)
    with _lock, db() as c:
        n = c.execute("UPDATE users SET salt=?,hash=?,iters=?,ver=ver+1,pw_changed=0 WHERE id=? AND role='coach'", (salt, h, it, cid)).rowcount
    return {"ok": True} if n else err("找不到教練", 404)


@app.post("/api/parent/coach/{cid}/delete")
async def coach_delete(cid: int, request: Request):
    u, e = need_parent(request)
    if e:
        return e
    with _lock, db() as c:
        c.execute("DELETE FROM coach_links WHERE coach_id=?", (cid,))
        c.execute("DELETE FROM users WHERE id=? AND role='coach'", (cid,))
    return {"ok": True}


# ---------- 題目回報（家長／老師審題用）----------
@app.get("/api/parent/qflags")
def qflags(request: Request):
    u, e = need_staff(request)
    if e:
        return e
    with db() as c:
        rows = c.execute("SELECT id,qid,comment,ts,status,COALESCE(by_name,'') by_name FROM qflags ORDER BY ts DESC LIMIT 500").fetchall()
    return {"flags": [dict(r) for r in rows]}


@app.post("/api/parent/qflag")
async def qflag_add(request: Request):
    u, e = need_staff(request)
    if e:
        return e
    d = await body_json(request)
    qid = str((d or {}).get("qid", ""))[:20]
    comment = str((d or {}).get("comment", "")).strip()[:500]
    if not re.match(r"^[A-Za-z0-9\-]{1,20}$", qid) or not comment:
        return err("請寫下哪一題、有什麼問題")
    with _lock, db() as c:
        c.execute("INSERT INTO qflags(qid,comment,ts,by_name) VALUES(?,?,?,?)", (qid, comment, time.time(), u["display"] or u["name"]))
    return {"ok": True}


@app.post("/api/parent/qflag/{fid}/status")
async def qflag_status(fid: int, request: Request):
    u, e = need_staff(request)
    if e:
        return e
    d = await body_json(request)
    st = "done" if (d or {}).get("status") == "done" else "open"
    with _lock, db() as c:
        c.execute("UPDATE qflags SET status=? WHERE id=?", (st, fid))
    return {"ok": True}


# ---------- 靜態檔 ----------
def _web_version() -> str:
    """以 web/ 底下最新的修改時間當版本號；加在 js/css 網址後面，更新部署後瀏覽器就一定抓新檔
    （CDN／反向代理可能讓 js/css 在瀏覽器快取 4 小時，光靠 no-cache 沒用）。"""
    try:
        return str(int(max(f.stat().st_mtime for f in WEB_DIR.iterdir() if f.is_file())))
    except ValueError:
        return "0"


_ASSET_RE = re.compile(r'((?:src|href)=")([\w.\-]+\.(?:js|css))(")')


@app.get("/")
def index():
    html = (WEB_DIR / "index.html").read_text(encoding="utf-8")
    v = _web_version()
    html = _ASSET_RE.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={v}{m.group(3)}", html)
    return Response(html, media_type="text/html; charset=utf-8", headers={"Cache-Control": "no-cache"})


@app.get("/{path:path}")
def static(path: str):
    p = (WEB_DIR / path).resolve()
    if WEB_DIR.resolve() not in p.parents or not p.is_file():
        return Response("Not found", status_code=404)
    return FileResponse(p, headers={"Cache-Control": "no-cache"})
