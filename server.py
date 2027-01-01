#!/usr/bin/env python3
"""Nomad Messages 1.1.2 - private chat server for Project NOMAD.

Python standard library only. Program lives in /srv/nomad-messages,
data lives in /app (the Nomad volume) and is never overwritten on start.
"""
import base64, hashlib, hmac, html, io, json, os, re, secrets, shutil, sys
import threading, time, uuid, zipfile
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, quote

APP_VERSION = "1.3.0"
APP_NAME = "Nomad Messages"
PORT = int(os.environ.get("PORT", "8580"))
DATA_ROOT = os.environ.get("DATA_DIR", "/app")
HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, "public")
DATA = os.path.join(DATA_ROOT, "data")
PICS = os.path.join(DATA, "pictures")
SOUNDS = os.path.join(DATA, "sounds")
SOUND_EXT = {"mp3": "audio/mpeg", "wav": "audio/wav", "ogg": "audio/ogg", "m4a": "audio/mp4"}
MAX_SOUND = 1024 * 1024
MAX_SOUNDS = 5
BACKUPS = os.path.join(DATA_ROOT, "backups")
STATE_FILE = os.path.join(DATA, "messages.json")
SESS_FILE = os.path.join(DATA, "sessions.json")
SERVER_FILE = os.path.join(DATA, "server.json")
POS_FILE = os.path.join(DATA, "mesh-positions.json")   # 1.1.2: radio positions (not in backups)
ANDROID = os.path.join(DATA_ROOT, "android")
APK_RE = re.compile(r"n-messages-(\d+)\.(\d+)\.(\d+)\.apk$")
MAX_BODY = 60 * 1024 * 1024
MAX_PICS = 6
COLORS = ["#2e7d6b", "#3d6fb6", "#b5543c", "#8a5bb5", "#c08a1e", "#3f8f3a", "#c2477a", "#4f6d7a"]

lock = threading.RLock()
cond = threading.Condition(lock)
state = None
sessions = {}          # token -> {pid, last, created}
typing = {}            # conv -> {pid: ts}
tick = 0               # wakes pollers for typing changes
fails = {}             # pid -> [count, locked_until]
pending_restores = {}  # token -> {path, created}
pic_index = {}         # pic id -> conv id ('' for avatars)
last_change = 0.0
dirty = False          # last-used times changed but not saved yet
server_id = ""


def now():
    return time.time()


def new_id():
    return uuid.uuid4().hex[:12]


def log(*a):
    print(*a, flush=True)


# ---------------------------------------------------------------- storage
def empty_state():
    return {
        "app": "nomad-messages", "format": 1, "rev": 1,
        "people": [], "conversations": [], "messages": {}, "reads": {},
        "pinned": {}, "devices": {}, "react_events": [],
        "settings": {
            "pins_off_all": False, "keep_admin_pin": True, "auto_signout": 0,
            "cleanup_msgs_days": 0, "cleanup_pics_days": 0, "cleanup_keep_pinned": False,
            "backups_keep": 5, "tz_offset_min": 0,
            "unused_enabled": True, "unused_days": 365, "android_popup": True, "server_name": "",
            "kid_edit_min": 15, "kid_emoji_on": True, "kid_emoji_max": 20, "kid_emoji_min": 10,
            "new_device_pin": False, "admin_read_all": True,
        },
        "meta": {"created": now(), "last_nightly": 0, "last_backup_rev": 0, "last_cleanup_day": ""},
    }


def fix_state(s):
    base = empty_state()
    for k, v in base.items():
        if k not in s:
            s[k] = v
    for k, v in base["settings"].items():
        s["settings"].setdefault(k, v)
    for k, v in base["meta"].items():
        s["meta"].setdefault(k, v)
    t = now()
    for p in s["people"]:
        # 1.0.0 didn't record this: start counting from the update (or restore).
        p.setdefault("last_used", t)
    if not isinstance(s.get("devices"), dict):
        s["devices"] = {}
    if not isinstance(s.get("react_events"), list):
        s["react_events"] = []
    for c in s["conversations"]:
        s["messages"].setdefault(c["id"], [])
        s["reads"].setdefault(c["id"], {})
        c.setdefault("purge_rev", 0)
    if not isinstance(s.get("mesh_out"), list):
        s["mesh_out"] = []
    if not isinstance(s.get("mc_out"), list):          # 1.2.0: MeshCore send queue
        s["mc_out"] = []
    for k in ("radio_seen", "catchup_at"):            # 1.2.0: catch-up
        if not isinstance(s.get(k), dict):
            s[k] = {}
    if not isinstance(s["settings"].get("mesh"), dict):
        s["settings"]["mesh"] = mesh_defaults()
    for k, v in mesh_defaults().items():
        s["settings"]["mesh"].setdefault(k, v)
    if not isinstance(s["settings"]["mesh"].get("catchup"), dict):
        s["settings"]["mesh"]["catchup"] = mesh_defaults()["catchup"]
    for k, v in mesh_defaults()["catchup"].items():
        s["settings"]["mesh"]["catchup"].setdefault(k, v)
    if not isinstance(s["settings"].get("meshcore"), dict):
        s["settings"]["meshcore"] = mc_defaults()
    for k, v in mc_defaults().items():
        s["settings"]["meshcore"].setdefault(k, v)
    return s


def safe_name(name, maxlen=120):
    """True for a plain file name: letters, digits, _ - and dots, no path, not too long.
    Linear time (1.2.1: replaces a backup-name pattern that could be slow on odd input)."""
    if not isinstance(name, str) or not 0 < len(name) <= maxlen or name.startswith("."):
        return False
    return all(ch.isalnum() or ch in "_-." for ch in name) and ".." not in name


def file_in(folder, name, suffix=""):
    """The real path of `name` inside `folder`, taken from the folder's own listing (so a name from a
    request is never used as a path), or None. 1.2.1."""
    if not safe_name(name) or (suffix and not name.endswith(suffix)):
        return None
    try:
        for f in os.listdir(folder):
            if f == name:
                fp = os.path.realpath(os.path.join(folder, f))
                base = os.path.realpath(folder)
                if fp.startswith(base + os.sep) and os.path.isfile(fp):
                    return fp
    except OSError:
        pass
    return None


def atomic_write(path, data_bytes):
    tmp = path + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data_bytes)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)


def save():
    atomic_write(STATE_FILE, json.dumps(state, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def save_sessions():
    try:
        atomic_write(SESS_FILE, json.dumps(sessions).encode())
    except Exception as e:
        log("could not save sessions:", e)


def rebuild_pic_index():
    pic_index.clear()
    for cid, msgs in state["messages"].items():
        for m in msgs:
            for p in m.get("pics", []):
                if not p.get("removed"):
                    pic_index[p["id"]] = cid
    for p in state["people"]:
        if p.get("avatar"):
            pic_index[p["avatar"]] = ""
    for c in state["conversations"]:
        if c.get("picture"):
            pic_index[c["picture"]] = c["id"]


def load():
    global state
    global server_id
    os.makedirs(PICS, exist_ok=True)
    os.makedirs(SOUNDS, exist_ok=True)
    os.makedirs(BACKUPS, exist_ok=True)
    os.makedirs(ANDROID, exist_ok=True)
    try:
        server_id = json.load(open(SERVER_FILE))["id"]
    except Exception:
        server_id = uuid.uuid4().hex
        atomic_write(SERVER_FILE, json.dumps({"id": server_id, "created": now()}).encode())
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "rb") as f:
                state = fix_state(json.loads(f.read().decode("utf-8")))
        except Exception as e:
            bad = STATE_FILE + ".broken-" + datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
            shutil.copy2(STATE_FILE, bad)
            log("messages.json could not be read (%s); kept as %s and starting empty" % (e, bad))
            state = empty_state()
            save()
    else:
        state = empty_state()
        save()
    if os.path.exists(SESS_FILE):
        try:
            sessions.update(json.load(open(SESS_FILE)))
        except Exception:
            pass
    rebuild_pic_index()


def changed():
    """Call with lock held after changing state."""
    global last_change
    state["rev"] += 1
    last_change = now()
    save()
    cond.notify_all()


def bump_tick():
    global tick
    tick += 1
    cond.notify_all()


# ---------------------------------------------------------------- people / pins
def hash_pin(pin, salt=None):
    salt = salt or secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", pin.encode(), bytes.fromhex(salt), 120000).hex()
    return salt, h


def check_pin(p, pin):
    if not p.get("pin_hash") or pin is None:
        return False
    _, h = hash_pin(str(pin), p["pin_salt"])
    return hmac.compare_digest(h, p["pin_hash"])


def valid_pin(pin):
    return isinstance(pin, str) and re.fullmatch(r"\d{4,8}", pin) is not None


def person(pid):
    for p in state["people"]:
        if p["id"] == pid:
            return p
    return None


def active_people():
    return [p for p in state["people"] if not p.get("deleted")]


def is_admin(p):
    return p and p.get("role") == "admin" and not p.get("deleted")


def pin_required(p):
    s = state["settings"]
    if s["pins_off_all"]:
        return p.get("role") == "admin" and s["keep_admin_pin"]
    return not p.get("no_pin")


def public_person(p):
    return {"id": p["id"], "name": p["name"], "color": p["color"], "role": p.get("role", "member"),
            "avatar": p.get("avatar"), "deleted": bool(p.get("deleted")), "no_pin": bool(p.get("no_pin")),
            "pin_required": pin_required(p) if not p.get("deleted") else False,
            "has_pin": bool(p.get("pin_hash")), "simple": is_simple(p),
            "radio": p.get("radio_only") or None, "radios": mesh_radios_of(p["id"]) if state else []}


def admins():
    return [p for p in active_people() if p.get("role") == "admin"]


def is_simple(p):
    """Simple view (for children). Admins are never in Simple view."""
    return bool(p and p.get("simple") and p.get("role") != "admin" and not p.get("deleted"))


def admin_pin_ok(pin):
    pin = str(pin or "")
    return any(a.get("pin_hash") and check_pin(a, pin) for a in admins())


# ---------------------------------------------------------------- emojis (same rules as app.js)
def _strong(c):
    return 0x1F000 <= c <= 0x1FAFF or 0x2600 <= c <= 0x27BF


def _weak(c):
    return (c in (0xA9, 0xAE, 0x203C, 0x2049, 0x2122, 0x2139, 0x24C2, 0x3030, 0x303D, 0x3297, 0x3299)
            or 0x2190 <= c <= 0x21FF or 0x2300 <= c <= 0x23FF or 0x25A0 <= c <= 0x25FF or 0x2B00 <= c <= 0x2BFF)


def _ext(c):
    return c == 0xFE0F or 0x1F3FB <= c <= 0x1F3FF or 0xE0020 <= c <= 0xE007F or c == 0x20E3


def emoji_split(text):
    """Splits text into [(piece, is_emoji)]. A whole emoji (skin tone, flag, family, keycap) is one piece."""
    cps = [ord(ch) for ch in text or ""]
    n, i, out = len(cps), 0, []
    while i < n:
        c = cps[i]
        start = i
        nxt = cps[i + 1] if i + 1 < n else 0
        if 0x1F1E6 <= c <= 0x1F1FF:
            i += 2 if 0x1F1E6 <= nxt <= 0x1F1FF else 1
        elif (0x30 <= c <= 0x39 or c in (0x23, 0x2A)) and (nxt == 0x20E3 or (nxt == 0xFE0F and i + 2 < n and cps[i + 2] == 0x20E3)):
            i += 2 if nxt == 0x20E3 else 3
        elif _strong(c) or (_weak(c) and nxt == 0xFE0F):
            i += 1
            while True:
                while i < n and _ext(cps[i]):
                    i += 1
                if i + 1 < n and cps[i] == 0x200D and (_strong(cps[i + 1]) or _weak(cps[i + 1])):
                    i += 2
                    continue
                break
        else:
            out.append((chr(c), False))
            i += 1
            continue
        out.append(("".join(chr(x) for x in cps[start:i]), True))
    return out


def emoji_count(text):
    return sum(1 for _, e in emoji_split(text) if e)


def emoji_keep(text, keep):
    """Keeps the first `keep` emojis; returns (text, how many were taken out)."""
    res, n, gone = [], 0, 0
    for piece, e in emoji_split(text):
        if e:
            n += 1
            if n > keep:
                gone += 1
                continue
        res.append(piece)
    t = "".join(res)
    if gone:
        t = re.sub(r"[ \t]{2,}", " ", t)
    return t, gone


def emoji_left(p):
    """(how many emojis this child can still send, seconds until more are allowed). None if no limit."""
    s = state["settings"]
    if not is_simple(p) or not s.get("kid_emoji_on"):
        return None
    win = max(1, int(s.get("kid_emoji_min") or 10)) * 60
    t = now()
    log_ = [x for x in p.get("emoji_log", []) if t - x[0] < win]
    p["emoji_log"] = log_
    used = sum(x[1] for x in log_)
    left = max(0, int(s.get("kid_emoji_max") or 0) - used)
    wait = int(min(x[0] for x in log_) + win - t + 1) if log_ else 0
    return left, max(0, wait)


def wait_text(sec):
    m = (sec + 59) // 60
    return "%d minute%s" % (m, "" if m == 1 else "s")


def emoji_use(p, n):
    if n > 0 and emoji_left(p) is not None:
        p.setdefault("emoji_log", []).append([now(), n])


def kid_edit_ok(p, m):
    if not is_simple(p):
        return True
    mins = int(state["settings"].get("kid_edit_min") or 0)
    return mins > 0 and now() - m["ts"] <= mins * 60


# ---------------------------------------------------------------- reactions to your messages (for notifications)
def note_reaction(c, m, by, emoji, added):
    ev = state["react_events"]
    if added:
        if m["from"] == by["id"]:
            return
        ev.append({"id": new_id(), "conv": c["id"], "msg": m["id"], "to": m["from"], "by": by["id"],
                   "emoji": emoji, "ts": now()})
        cut = now() - 7 * 86400
        state["react_events"] = [x for x in ev if x["ts"] > cut][-500:]
    else:
        state["react_events"] = [x for x in ev if not (x["msg"] == m["id"] and x["by"] == by["id"] and x["emoji"] == emoji)]


def reactions_for(me, since=0.0, limit=30):
    """Reactions others added to this person's messages (still there), newest last."""
    out, names = [], {p["id"]: p["name"] for p in state["people"]}
    for x in state["react_events"]:
        if x["to"] != me["id"] or x["ts"] <= since:
            continue
        c = conv(x["conv"])
        if not c or not is_member(c, me["id"]):
            continue
        m = next((y for y in state["messages"].get(c["id"], []) if y["id"] == x["msg"]), None)
        if not m or m.get("deleted") or x["by"] not in (m.get("reactions") or {}).get(x["emoji"], []):
            continue
        txt = (m.get("text") or "").strip()
        if not txt:
            n = len([q for q in m.get("pics", []) if not q.get("removed")])
            txt = "📷 Picture" if n == 1 else ("📷 %d pictures" % n if n else "")
        out.append({"id": x["id"], "conv": c["id"], "msg": m["id"], "by": x["by"], "from": names.get(x["by"], "Someone"),
                    "emoji": x["emoji"], "ts": x["ts"], "text": txt[:120], "title": conv_title(c, me), "type": c["type"]})
    return out[-limit:]


def touch(p):
    """Record that this person used Nomad Messages (not background syncing)."""
    global dirty
    if p and not p.get("deleted"):
        p["last_used"] = now()
        dirty = True


def unused_days_left(p):
    s = state["settings"]
    if not s.get("unused_enabled") or p.get("role") == "admin" or p.get("deleted") or p.get("radio_only"):
        return None
    idle = (now() - p.get("last_used", now())) / 86400.0
    return s.get("unused_days", 365) - idle


def unused_report(days=None):
    """People who would be deleted now with this many days (Admins never)."""
    days = days or state["settings"].get("unused_days", 365)
    t = now()
    return [p for p in active_people() if p.get("role") != "admin" and not p.get("radio_only")
            and (t - p.get("last_used", t)) / 86400.0 > days]


def delete_person(p, keep=True):
    """Delete a person. Lock must be held. Caller calls changed()."""
    p["deleted"] = True
    p["role"] = "member"
    p["pin_hash"] = p["pin_salt"] = None
    mesh_person_deleted(p)
    for tok in [k for k, v in sessions.items() if v["pid"] == p["id"]]:
        del sessions[tok]
    save_sessions()
    drop = []
    for c in state["conversations"]:
        if c["type"] == "group" and p["id"] in c["members"]:
            c["members"].remove(p["id"])
        if c["type"] == "dm" and p["id"] in c["members"] and not keep:
            drop.append(c["id"])
    if not keep:
        for cid, msgs in state["messages"].items():
            kept = []
            for m in msgs:
                if m["from"] == p["id"]:
                    for pc in m.get("pics", []):
                        if not pc.get("removed"):
                            delete_pic_files(pc["id"])
                    continue
                kept.append(m)
            if len(kept) != len(msgs):
                state["messages"][cid] = kept
                c = conv(cid)
                if c:
                    c["purge_rev"] = state["rev"] + 1
        for cid in drop:
            delete_conv(cid)
    if p.get("avatar"):
        delete_pic_files(p["avatar"])
        p["avatar"] = None
    for snd in p.get("sounds", []):
        delete_sound_file(snd)
    p["sounds"] = []
    state["pinned"].pop(p["id"], None)


def sound_file(snd):
    return os.path.join(SOUNDS, "%s.%s" % (snd["id"], snd["ext"]))


def delete_sound_file(snd):
    try:
        os.remove(sound_file(snd))
    except OSError:
        pass


def delete_conv(cid):
    for m in state["messages"].get(cid, []):
        for p in m.get("pics", []):
            if not p.get("removed"):
                delete_pic_files(p["id"])
    c = conv(cid)
    if c and c.get("picture"):
        delete_pic_files(c["picture"])
    state["conversations"] = [x for x in state["conversations"] if x["id"] != cid]
    state["messages"].pop(cid, None)
    state["reads"].pop(cid, None)
    for lst in state["pinned"].values():
        if cid in lst:
            lst.remove(cid)


def run_unused():
    """Nightly: delete people who haven't used Nomad Messages in X days. Lock held."""
    if not state["settings"].get("unused_enabled"):
        return []
    gone = unused_report()
    for p in gone:
        delete_person(p, keep=True)
        log("deleted %s: not used in %d days" % (p["name"], state["settings"]["unused_days"]))
    if gone:
        changed()
    return [p["name"] for p in gone]


# ---------------------------------------------------------------- conversations
def conv(cid):
    for c in state["conversations"]:
        if c["id"] == cid:
            return c
    return None


def members(c):
    if c["type"] == "everyone":
        return [p["id"] for p in active_people()]
    return list(c.get("members", []))


def is_member(c, pid):
    return pid in members(c)


def admin_read_all():
    """Admin setting: can Admins open chats they aren't in? (a viewing rule, not encryption)"""
    return bool(state["settings"].get("admin_read_all", True))


def admin_peek(p):
    """An Admin may look into chats they aren't in only while "Admins can read all conversations" is on."""
    return is_admin(p) and admin_read_all()


def can_view(c, p):
    return is_member(c, p["id"]) or admin_peek(p)


def ensure_everyone():
    if not any(c["type"] == "everyone" for c in state["conversations"]):
        c = {"id": new_id(), "type": "everyone", "name": "Everyone", "emoji": "👥", "members": [],
             "created_by": None, "created": now(), "last_ts": now(), "purge_rev": 0}
        state["conversations"].insert(0, c)
        state["messages"][c["id"]] = []
        state["reads"][c["id"]] = {}


def find_msg(mid):
    for cid, msgs in state["messages"].items():
        for m in msgs:
            if m["id"] == mid:
                return cid, m
    return None, None


# ---------------------------------------------------------------- pictures
def decode_data_url(s):
    m = re.match(r"data:image/(jpeg|jpg|png|webp|gif);base64,(.*)$", s or "", re.S)
    if not m:
        raise ValueError("Picture must be a JPEG, PNG, WebP or GIF image.")
    raw = base64.b64decode(m.group(2))
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError("Picture is too big.")
    return raw


def store_pic(full_url, thumb_url, w=0, h=0):
    pid = new_id() + new_id()[:4]
    full = decode_data_url(full_url)
    thumb = decode_data_url(thumb_url) if thumb_url else full
    atomic_write(os.path.join(PICS, pid + ".jpg"), full)
    atomic_write(os.path.join(PICS, pid + "_t.jpg"), thumb)
    return {"id": pid, "w": int(w or 0), "h": int(h or 0), "size": len(full) + len(thumb)}


def delete_pic_files(pic_id):
    for suf in (".jpg", "_t.jpg"):
        try:
            os.remove(os.path.join(PICS, pic_id + suf))
        except FileNotFoundError:
            pass
    pic_index.pop(pic_id, None)


def folder_size(path):
    total = 0
    for root, _, files in os.walk(path):
        for f in files:
            try:
                total += os.path.getsize(os.path.join(root, f))
            except OSError:
                pass
    return total


# ---------------------------------------------------------------- backups
def utc_stamp():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d_%H-%M-%S")


def counts(s):
    return {"people": len([p for p in s["people"] if not p.get("deleted")]),
            "conversations": len(s["conversations"]),
            "messages": sum(len([m for m in v if not m.get("deleted")]) for v in s["messages"].values()),
            "pictures": sum(len([p for p in m.get("pics", []) if not p.get("removed")])
                            for v in s["messages"].values() for m in v)}


def make_backup(reason, protect=None, export_path=None):
    """Write a backup zip to BACKUPS (or to export_path). Returns its file name."""
    with lock:
        snap = json.dumps(state, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        info = {"app": "nomad-messages", "version": APP_VERSION, "created": now(), "reason": reason,
                "counts": counts(state)}
        pics = []
        for cid, msgs in state["messages"].items():
            for m in msgs:
                for p in m.get("pics", []):
                    if not p.get("removed"):
                        pics.append(p["id"])
        pics += [p["avatar"] for p in state["people"] if p.get("avatar")]
        pics += [c["picture"] for c in state["conversations"] if c.get("picture")]
        snds = ["%s.%s" % (x["id"], x["ext"]) for p in state["people"] for x in p.get("sounds", [])]
        rev = state["rev"]
    name = "nomad-messages-backup-%s-%s.zip" % (utc_stamp(), reason)
    n = 2
    while not export_path and os.path.exists(os.path.join(BACKUPS, name)):
        name = "nomad-messages-backup-%s-%s-%d.zip" % (utc_stamp(), reason, n)
        n += 1
    path = export_path or os.path.join(BACKUPS, name)
    tmp = path + ".tmp"
    with zipfile.ZipFile(tmp, "w") as z:
        z.writestr("messages.json", snap, compress_type=zipfile.ZIP_DEFLATED)
        z.writestr("info.json", json.dumps(info), compress_type=zipfile.ZIP_DEFLATED)
        for pid in pics:
            for suf in (".jpg", "_t.jpg"):
                fp = os.path.join(PICS, pid + suf)
                if os.path.exists(fp):
                    z.write(fp, "pictures/" + pid + suf, compress_type=zipfile.ZIP_STORED)
        for f in snds:
            fp = os.path.join(SOUNDS, f)
            if os.path.exists(fp):
                z.write(fp, "sounds/" + f, compress_type=zipfile.ZIP_STORED)
    os.replace(tmp, path)
    if export_path:
        return path
    with lock:
        state["meta"]["last_backup_rev"] = rev
        save()
    prune_backups(protect)
    log("backup made:", name)
    return name


def list_backups():
    out = []
    for f in sorted(os.listdir(BACKUPS), reverse=True):
        if not f.endswith(".zip"):
            continue
        fp = os.path.join(BACKUPS, f)
        item = {"name": f, "size": os.path.getsize(fp), "mtime": os.path.getmtime(fp), "reason": "", "counts": None}
        try:
            with zipfile.ZipFile(fp) as z:
                if "info.json" in z.namelist():
                    inf = json.loads(z.read("info.json"))
                    item["reason"] = inf.get("reason", "")
                    item["counts"] = inf.get("counts")
                    item["created"] = inf.get("created")
        except Exception:
            item["reason"] = "unreadable"
        out.append(item)
    return out


def prune_backups(protect=None):
    keep = max(1, int(state["settings"].get("backups_keep", 5)))
    files = sorted([f for f in os.listdir(BACKUPS) if f.endswith(".zip")],
                   key=lambda f: os.path.getmtime(os.path.join(BACKUPS, f)), reverse=True)
    kept = 0
    for f in files:
        if protect and f == protect:
            continue
        kept += 1
        if kept > keep:
            try:
                os.remove(os.path.join(BACKUPS, f))
                log("old backup deleted:", f)
            except OSError:
                pass


REASONS = {"nightly": "Nightly", "manual": "Manual", "before-restore": "Before restore",
           "before-cleanup": "Before cleanup change", "uploaded": "Uploaded"}


def read_backup_zip(path):
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        if "messages.json" not in names:
            raise ValueError("This is not a Nomad Messages backup (messages.json is missing).")
        s = json.loads(z.read("messages.json").decode("utf-8"))
        if s.get("app") != "nomad-messages":
            raise ValueError("This is not a Nomad Messages backup.")
        info = json.loads(z.read("info.json")) if "info.json" in names else {}
    return fix_state(s), info


def do_restore(path, from_name=None):
    s, info = read_backup_zip(path)
    safety = make_backup("before-restore", protect=from_name)
    newpics = PICS + ".new"
    newsnd = SOUNDS + ".new"
    for d in (newpics, newsnd):
        shutil.rmtree(d, ignore_errors=True)
        os.makedirs(d)
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if n.startswith("pictures/") and re.fullmatch(r"pictures/[0-9a-f]+(_t)?\.jpg", n):
                with z.open(n) as src, open(os.path.join(newpics, n[9:]), "wb") as dst:
                    shutil.copyfileobj(src, dst)
            elif re.fullmatch(r"sounds/[0-9a-f]+\.(mp3|wav|ogg|m4a)", n):
                with z.open(n) as src, open(os.path.join(newsnd, n[7:]), "wb") as dst:
                    shutil.copyfileobj(src, dst)
    global state
    with lock:
        old = PICS + ".old"
        shutil.rmtree(old, ignore_errors=True)
        os.replace(PICS, old)
        os.replace(newpics, PICS)
        shutil.rmtree(old, ignore_errors=True)
        shutil.rmtree(SOUNDS + ".old", ignore_errors=True)
        if os.path.exists(SOUNDS):
            os.replace(SOUNDS, SOUNDS + ".old")
        os.replace(newsnd, SOUNDS)
        shutil.rmtree(SOUNDS + ".old", ignore_errors=True)
        keep_count = state["settings"].get("backups_keep", 5)
        oldrev = state["rev"]
        state = s
        state["settings"]["backups_keep"] = state["settings"].get("backups_keep", keep_count)
        state["rev"] = max(oldrev, state.get("rev", 1)) + 1
        state["meta"]["restored_at"] = now()
        ensure_everyone()
        rebuild_pic_index()
        sessions.clear()
        save_sessions()
        changed()
    prune_backups(from_name)
    mesh_pkts.clear()
    mesh_rt["gen"] += 1
    mesh_wake.set()
    mc_acks.clear()
    mc_rt["gen"] += 1
    mc_wake.set()
    return safety, info


# ---------------------------------------------------------------- cleanup
def cleanup_preview(msg_days, pic_days, keep_pinned):
    t = now()
    pinned = set()
    if keep_pinned:
        for lst in state["pinned"].values():
            pinned.update(lst)
    nm = npics = 0
    for cid, msgs in state["messages"].items():
        if cid in pinned:
            continue
        for m in msgs:
            age = (t - m["ts"]) / 86400
            if msg_days and age > msg_days:
                nm += 1
                npics += len([p for p in m.get("pics", []) if not p.get("removed")])
            elif pic_days and age > pic_days:
                npics += len([p for p in m.get("pics", []) if not p.get("removed")])
    return nm, npics


def run_cleanup():
    """Apply the saved cleanup settings. Lock must be held."""
    s = state["settings"]
    md, pd, kp = s["cleanup_msgs_days"], s["cleanup_pics_days"], s["cleanup_keep_pinned"]
    if not md and not pd:
        return 0, 0
    t = now()
    pinned = set()
    if kp:
        for lst in state["pinned"].values():
            pinned.update(lst)
    nm = npics = 0
    for cid, msgs in state["messages"].items():
        if cid in pinned:
            continue
        keep = []
        purged = False
        for m in msgs:
            age = (t - m["ts"]) / 86400
            if md and age > md:
                for p in m.get("pics", []):
                    if not p.get("removed"):
                        delete_pic_files(p["id"])
                        npics += 1
                nm += 1
                purged = True
                continue
            if pd and age > pd:
                for p in m.get("pics", []):
                    if not p.get("removed"):
                        delete_pic_files(p["id"])
                        p["removed"] = True
                        p["removed_days"] = pd
                        npics += 1
                        purged = True
            keep.append(m)
        state["messages"][cid] = keep
        if purged:
            c = conv(cid)
            if c:
                c["purge_rev"] = state["rev"] + 1
    if nm or npics:
        changed()
        log("cleanup removed %d messages and %d pictures" % (nm, npics))
    return nm, npics


# ---------------------------------------------------------------- nightly worker
def nightly_worker():
    while True:
        time.sleep(120)
        try:
            with lock:
                off = state["settings"].get("tz_offset_min", 0)
                local = datetime.fromtimestamp(now() - off * 60, timezone.utc)
                day = local.strftime("%Y-%m-%d")
                due = local.hour >= 3 and state["meta"].get("last_cleanup_day") != day
            if not due:
                continue
            with lock:
                need_backup = state["rev"] != state["meta"].get("last_backup_rev")
            if need_backup:
                make_backup("nightly")
            with lock:
                run_cleanup()
                run_unused()
                old = [k for k, d in state["devices"].items() if now() - d.get("last_seen", 0) > 90 * 86400]
                for k in old:
                    del state["devices"][k]
                if old:
                    changed()
                state["meta"]["last_cleanup_day"] = day
                state["meta"]["last_nightly"] = now()
                save()
        except Exception as e:
            log("nightly job error:", e)


def session_worker():
    global dirty
    while True:
        time.sleep(60)
        with lock:
            if dirty:
                dirty = False
                save()
            mins = state["settings"].get("auto_signout", 0)
            if mins:
                t = now()
                gone = [k for k, v in sessions.items() if t - v.get("last", 0) > mins * 60
                        and not is_simple(person(v.get("pid")))]
                for k in gone:
                    del sessions[k]
                if gone:
                    save_sessions()
            for k in list(pending_restores):
                if now() - pending_restores[k]["created"] > 3600:
                    try:
                        os.remove(pending_restores[k]["path"])
                    except OSError:
                        pass
                    del pending_restores[k]


# ---------------------------------------------------------------- views for the browser
def msg_view(m):
    return {k: m.get(k) for k in ("id", "from", "ts", "text", "pics", "reply_to", "edited", "deleted",
                                  "reactions", "mrev", "deleted_by", "cid", "via", "node", "mesh", "mcore")}


def conv_summary(c, me):
    msgs = state["messages"].get(c["id"], [])
    last = None
    for m in reversed(msgs):
        last = m
        break
    rd = state["reads"].get(c["id"], {}).get(me["id"], 0)
    unread = 0
    member = is_member(c, me["id"])
    if member:
        for m in reversed(msgs):
            if m["ts"] <= rd:
                break
            if m["from"] != me["id"] and not m.get("deleted"):
                unread += 1
    preview = ""
    if last:
        if last.get("deleted"):
            preview = "Message deleted"
        else:
            preview = (last.get("text") or "").strip().replace("\n", " ")[:120]
            if not preview and last.get("pics"):
                n = len(last["pics"])
                preview = "📷 Picture" if n == 1 else "📷 %d pictures" % n
    return {"id": c["id"], "type": c["type"], "name": c.get("name", ""), "emoji": c.get("emoji", ""),
            "picture": c.get("picture"), "members": members(c), "created_by": c.get("created_by"),
            "last_ts": last["ts"] if last else c.get("created", 0), "last_from": last["from"] if last else None,
            "last_id": last["id"] if last else None, "preview": preview, "unread": unread, "member": member,
            "pinned": c["id"] in state["pinned"].get(me["id"], []), "purge_rev": c.get("purge_rev", 0),
            "count": len(msgs), "mesh": conv_mesh_label(c), "mcore": mc_label(c)}


def state_view(me):
    t = now()
    convs = [conv_summary(c, me) for c in state["conversations"] if can_view(c, me)]
    seen = {c["id"] for c in convs}
    ty = {}
    for cid, d in typing.items():
        if cid not in seen:
            continue
        names = [pid for pid, ts in d.items() if t - ts < 6 and pid != me["id"]]
        if names:
            ty[cid] = names
    s = state["settings"]
    out = {"rev": state["rev"], "tick": tick, "me": public_person(me), "version": APP_VERSION,
           "people": [public_person(p) for p in state["people"]],
           "conversations": convs, "typing": ty,
           "settings": {"pins_off_all": s["pins_off_all"], "keep_admin_pin": s["keep_admin_pin"],
                        "auto_signout": s["auto_signout"], "admin_read_all": admin_read_all()},
           "restored_at": state["meta"].get("restored_at", 0), "must_change": bool(me.get("must_change"))}
    if is_admin(me):
        out["admin"] = {k: s[k] for k in s}
        out["last_used"] = {p["id"]: p.get("last_used") for p in active_people()}
        warn = []
        for p in active_people():
            left = unused_days_left(p)
            if left is not None and left <= 7:
                warn.append({"id": p["id"], "name": p["name"], "days_left": max(0, int(left + 0.999))})
        out["unused_warn"] = warn
    out["android"] = {"popup": s.get("android_popup", True), "apk": apk_info()}
    out["my_sounds"] = [{"id": x["id"], "name": x["name"], "ext": x["ext"], "size": x.get("size", 0)} for x in me.get("sounds", [])]
    out["server_name"] = s.get("server_name") or ""
    out["settings"]["kid_edit_min"] = s.get("kid_edit_min", 15)
    out["my_reacts"] = reactions_for(me, now() - 2 * 86400)
    out["mesh"] = mesh_public()
    out["mcore"] = mc_public()
    out["radio_catchup"] = bool(mesh_cfg()["catchup"].get("enabled"))
    if is_simple(me):
        el = emoji_left(me)
        out["kid"] = {"edit_min": s.get("kid_edit_min", 15),
                      "emoji": None if el is None else {"max": s.get("kid_emoji_max", 20), "minutes": s.get("kid_emoji_min", 10),
                                                        "log": me.get("emoji_log", [])}}
    return out


# ---------------------------------------------------------------- Android app files
def apk_info():
    best = None
    try:
        for f in os.listdir(ANDROID):
            m = APK_RE.match(f)
            if m:
                v = tuple(int(x) for x in m.groups())
                if not best or v > best[0]:
                    best = (v, f)
    except OSError:
        return None
    if not best:
        return None
    fp = os.path.join(ANDROID, best[1])
    return {"version": "%d.%d.%d" % best[0], "file": best[1], "size": os.path.getsize(fp),
            "built": os.path.getmtime(fp)}


def size_text(n):
    return "%.1f MB" % (n / 1048576.0) if n >= 1048576 else "%d KB" % max(1, round(n / 1024.0))


def changelog_entries():
    """CHANGELOG.md as [{title, version, items:[html]}], newest first."""
    fp = os.path.join(ANDROID, "CHANGELOG.md")
    if not os.path.exists(fp):
        return []
    out = []
    for line in open(fp, encoding="utf-8").read().splitlines():
        if line.startswith("## "):
            title = line[3:].strip()
            m = re.match(r"(\d+\.\d+\.\d+)", title)
            out.append({"title": title, "version": m.group(1) if m else title, "items": []})
        elif line.startswith("- ") and out:
            t = html.escape(line[2:].strip())
            out[-1]["items"].append(re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t))
    return out


def changelog_html():
    fp = os.path.join(ANDROID, "CHANGELOG.md")
    if not os.path.exists(fp):
        return ""
    out = []
    for line in open(fp, encoding="utf-8").read().splitlines():
        t = html.escape(line.strip())
        t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
        if line.startswith("# "):
            continue
        if line.startswith("## "):
            out.append("<h3>%s</h3>" % t[3:])
        elif line.startswith("- "):
            out.append("<li>%s</li>" % t[2:])
        elif t:
            out.append("<p>%s</p>" % t)
    return "\n".join(out).replace("</h3>\n<li>", "</h3>\n<ul><li>").replace("</li>\n<h3>", "</li></ul>\n<h3>") + ("</ul>" if out and out[-1].startswith("<li>") else "")


def android_page():
    a = apk_info()
    esc = html.escape
    if a:
        when = datetime.fromtimestamp(a["built"] - state["settings"].get("tz_offset_min", 0) * 60, timezone.utc)
        body = ("<p class='v'>Version <b>%s</b> · built %s · about %s</p>"
                "<p><a class='btn' href='/android/%s'>⬇ Download N-Messages</a></p>"
                "<div id='qr' class='qr'></div>"
                "<ol><li>Tap <b>Download</b>, then open the downloaded file.</li>"
                "<li>If Android asks, allow your browser to <b>install unknown apps</b>, then go back.</li>"
                "<li>Tap <b>Install</b> (or <b>Update</b>). If Play Protect warns, tap <b>More details › Install anyway</b>.</li>"
                "<li>Open N-Messages, allow notifications, and let it run in the background.</li></ol>"
                % (esc(a["version"]), esc(when.strftime("%b %d, %Y %I:%M %p")), size_text(a["size"]), esc(a["file"])))
    else:
        body = "<p>The Android app hasn't been built yet. An Admin builds it on nomad1 (see the N-Messages directions).</p>"
    entries = changelog_entries()
    cl = ""
    if entries:
        def entry(e):
            return "<h3>%s</h3><ul>%s</ul>" % (esc(e["title"]), "".join("<li>%s</li>" % i for i in e["items"]))
        cl = "".join(entry(e) for e in entries[:3])
        if len(entries) > 3:
            cl += "<details><summary>Show older versions (%d)</summary>%s</details>" % (len(entries) - 3, "".join(entry(e) for e in entries[3:]))
        cl = "<section><h2>What's new</h2>%s</section>" % cl
    qr = ("<script src='/qr.js'></script><script>(function(){if(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))return;"
          "var el=document.getElementById('qr');if(!el||typeof qrcode==='undefined')return;var u=location.origin+'/android';"
          "var q=qrcode(0,'M');q.addData(u);q.make();el.innerHTML=q.createSvgTag({cellSize:5,margin:2})+"
          "'<div><b>Scan with your phone\\'s camera</b> to open this page on the phone.<br><code>'+u+'</code></div>';})();</script>") if a else ""
    return ("<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width, initial-scale=1'>"
            "<title>N-Messages for Android</title><link rel='icon' href='/favicon.svg'><style>"
            "body{font-family:system-ui,sans-serif;margin:0;background:#f4f1e6;color:#222}"
            "header{background:#34472f;color:#f4f1e6;padding:16px;font-size:1.3em;font-weight:700}"
            "main{max-width:680px;margin:0 auto;padding:16px}.btn{display:inline-block;background:#4f7a3a;color:#fff;"
            "padding:12px 20px;border-radius:10px;text-decoration:none;font-size:1.1em}.v{color:#555}"
            "section{background:#fff;border:1px solid #ddd8c8;border-radius:12px;padding:6px 16px;margin-top:18px}"
            "h3{margin:14px 0 6px;color:#3f6a2c}summary{cursor:pointer;color:#3f6a2c;font-weight:600;margin:12px 0}"
            ".qr{display:flex;gap:14px;align-items:center;margin:10px 0}.qr svg{background:#fff;border-radius:8px}"
            "</style></head><body><header>💬 N-Messages for Android</header><main>"
            "<p>Nomad Messages on Android phones and tablets (Android 8 or newer), with notifications when the app is closed.</p>"
            "%s%s<p><a href='/'>← Back to Nomad Messages</a></p></main>%s</body></html>"
            % (body, cl, qr))


# ---------------------------------------------------------------- export
def fmt_time(ts, off):
    return datetime.fromtimestamp(ts - off * 60, timezone.utc).strftime("%b %d, %Y %I:%M %p")


def export_conversation(c, fmt, off):
    names = {p["id"]: p["name"] + (" (former member)" if p.get("deleted") else "") for p in state["people"]}
    title = conv_title(c, None)
    msgs = state["messages"].get(c["id"], [])
    if fmt == "txt":
        lines = ["%s - %s" % (APP_NAME, title), "Exported %s" % fmt_time(now(), off), ""]
        for m in msgs:
            who = names.get(m["from"], "Unknown")
            if m.get("deleted"):
                body = "(message deleted)"
            else:
                body = m.get("text") or ""
                np_ = len([p for p in m.get("pics", []) if not p.get("removed")])
                if np_:
                    body += ("\n" if body else "") + "[%d picture%s]" % (np_, "" if np_ == 1 else "s")
            lines.append("[%s] %s: %s" % (fmt_time(m["ts"], off), who, body))
        return "text/plain; charset=utf-8", ("\n".join(lines) + "\n").encode("utf-8"), "txt"
    buf = io.BytesIO()
    esc = html.escape
    rows = []
    with zipfile.ZipFile(buf, "w") as z:
        for m in msgs:
            who = esc(names.get(m["from"], "Unknown"))
            if m.get("deleted"):
                body = "<i>Message deleted</i>"
            else:
                body = esc(m.get("text") or "").replace("\n", "<br>")
                pics = ""
                for p in m.get("pics", []):
                    if p.get("removed"):
                        pics += '<div class="rm">Picture removed</div>'
                        continue
                    fp = os.path.join(PICS, p["id"] + ".jpg")
                    if os.path.exists(fp):
                        z.write(fp, "pictures/" + p["id"] + ".jpg", compress_type=zipfile.ZIP_STORED)
                        pics += '<a href="pictures/%s.jpg"><img src="pictures/%s.jpg"></a>' % (p["id"], p["id"])
                if pics:
                    body += '<div class="pics">%s</div>' % pics
                if m.get("reactions"):
                    body += '<div class="re">%s</div>' % " ".join(
                        "%s %d" % (esc(e), len(v)) for e, v in m["reactions"].items() if v)
            rows.append('<div class="m"><div class="h"><b>%s</b> <span>%s</span></div><div>%s</div></div>'
                        % (who, esc(fmt_time(m["ts"], off)), body))
        page = ("<!DOCTYPE html><html><head><meta charset='utf-8'><title>%s - %s</title><style>"
                "body{font-family:system-ui,sans-serif;max-width:800px;margin:20px auto;padding:0 12px;color:#222}"
                ".m{border-bottom:1px solid #eee;padding:8px 0}.h span{color:#888;font-size:12px}"
                ".pics img{max-width:240px;max-height:240px;margin:4px;border-radius:6px}"
                ".re{color:#555;font-size:13px}.rm{color:#999;font-size:12px}</style></head><body>"
                "<h1>%s</h1><p>%s · exported %s · %d messages</p>%s</body></html>"
                % (esc(APP_NAME), esc(title), esc(title), esc(APP_NAME), esc(fmt_time(now(), off)),
                   len(msgs), "\n".join(rows)))
        z.writestr("conversation.html", page.encode("utf-8"), compress_type=zipfile.ZIP_DEFLATED)
    return "application/zip", buf.getvalue(), "zip"


def conv_title(c, me):
    if c["type"] == "dm":
        others = [person(x) for x in c["members"] if not me or x != me["id"]]
        return " & ".join(p["name"] for p in others if p) or "Direct message"
    return c.get("name") or "Group"


# ---------------------------------------------------------------- Meshtastic (LoRa radios), new in 1.1.0
# Nomad Messages talks to one "base" Meshtastic radio over Meshtastic's TCP API (port 4403).
# A USB radio on nomad1 is reached through the nomad-mesh-bridge container, which turns
# the USB port into that TCP API. Everything here is Python's standard library: a tiny
# protobuf reader/writer for the few Meshtastic messages we need.
import socket, struct, random, select

MESH_BCAST = 0xFFFFFFFF
MESH_TEXT, MESH_NODEINFO, MESH_ROUTING = 1, 4, 5
MESH_POSITION, MESH_TELEMETRY = 3, 67      # 1.1.2
POS_TRAIL_HOURS = 72                       # 1.1.2: how much of each radio's trail is kept
MESH_PART = 200             # bytes of text per radio packet (Meshtastic allows about 228)
MESH_GAP = 4.0              # seconds between packets we send
MESH_ACK_WAIT = 150         # seconds to wait for a delivery ack
MESH_PRESETS = {0: "LongFast", 1: "LongSlow", 2: "VeryLongSlow", 3: "MediumSlow", 4: "MediumFast",
                5: "ShortSlow", 6: "ShortFast", 7: "LongModerate", 8: "ShortTurbo"}
MESH_ERRORS = {1: "no route", 2: "got a NAK", 3: "timed out", 4: "no interface", 5: "too many retries",
               6: "no channel", 7: "too large", 8: "no response", 9: "duty cycle limit", 32: "bad request",
               33: "not authorized", 34: "PKI failed", 35: "unknown public key", 36: "admin key error",
               37: "rate limited"}

mesh_wake = threading.Event()
mesh_send_lock = threading.Lock()
mesh_rt = {"connected": False, "sock": None, "error": "", "since": 0, "last_packet": 0, "my_num": 0,
           "fw": "", "nodes": {}, "channels": {}, "preset": "", "hop_limit": 3, "addr": "", "gen": 0}
mesh_pkts = {}              # our packet id -> {mid, cid, t}
mesh_seen = []              # recent (from, id) to drop duplicates
mesh_claims = {}            # 4-digit code -> {pid, exp}
mesh_hints = {}             # node -> last time we sent the @Name/#Group hint


def mesh_defaults():
    """Meshtastic's own settings, plus (1.2.0) the settings both radio networks share:
    kids_send, reply_min, no_radio_send, share (positions for Nomad Navigator) and catchup."""
    return {"enabled": False, "host": "auto", "port": 4403, "bridge": {}, "radios": {}, "kids_send": False,
            "reply_min": 60, "no_radio_send": [], "share": {"enabled": False, "key": ""},
            "catchup": {"enabled": False, "away_min": 30, "max": 10, "hours": 2}}


NETS = ("mt", "mc")                         # 1.2.0: Meshtastic and MeshCore
NET_NAME = {"mt": "Meshtastic", "mc": "MeshCore"}
NET_KEY = {"mt": "mesh", "mc": "mcore"}      # where a message keeps its radio marks
NET_VIA = {"mt": "mesh", "mc": "meshcore"}   # msg["via"] for a message that came in over that network


def net_of(nid):
    return "mc" if str(nid or "").startswith("mc") else "mt"


def net_cfg(net):
    return mc_cfg() if net == "mc" else mesh_cfg()


def net_on(net):
    return bool(net_cfg(net).get("enabled"))


def mesh_cfg():
    m = state["settings"].get("mesh")
    if not isinstance(m, dict):
        m = state["settings"]["mesh"] = mesh_defaults()
    for k, v in mesh_defaults().items():
        m.setdefault(k, v)
    return m


# -- protobuf (only what Meshtastic needs)
def pb_varint(n):
    out = bytearray()
    n &= 0xFFFFFFFFFFFFFFFF
    while True:
        b = n & 0x7F
        n >>= 7
        if n:
            out.append(b | 0x80)
        else:
            out.append(b)
            return bytes(out)


def pb_v(f, v):
    return pb_varint(f << 3) + pb_varint(int(v))


def pb_b(f, b):
    if isinstance(b, str):
        b = b.encode("utf-8")
    return pb_varint((f << 3) | 2) + pb_varint(len(b)) + b


def pb_f32(f, v):
    return pb_varint((f << 3) | 5) + struct.pack("<I", int(v) & 0xFFFFFFFF)


def pb_parse(b):
    """bytes -> {field: [values]} (varint/fixed as int, length-delimited as bytes)."""
    out, i, n = {}, 0, len(b)
    while i < n:
        key, shift = 0, 0
        while True:
            c = b[i]; i += 1
            key |= (c & 0x7F) << shift; shift += 7
            if not c & 0x80:
                break
        f, wt = key >> 3, key & 7
        if wt == 0:
            v, shift = 0, 0
            while True:
                c = b[i]; i += 1
                v |= (c & 0x7F) << shift; shift += 7
                if not c & 0x80:
                    break
        elif wt == 1:
            v = struct.unpack_from("<Q", b, i)[0]; i += 8
        elif wt == 2:
            ln, shift = 0, 0
            while True:
                c = b[i]; i += 1
                ln |= (c & 0x7F) << shift; shift += 7
                if not c & 0x80:
                    break
            v = bytes(b[i:i + ln]); i += ln
        elif wt == 5:
            v = struct.unpack_from("<I", b, i)[0]; i += 4
        else:
            raise ValueError("bad wire type %d" % wt)
        out.setdefault(f, []).append(v)
    return out


def pb1(d, f, default=None):
    v = d.get(f)
    return v[0] if v else default


def pb_s(d, f):
    v = pb1(d, f, b"")
    try:
        return v.decode("utf-8", "replace") if isinstance(v, bytes) else ""
    except Exception:
        return ""


def node_id(num):
    return "!%08x" % (num & 0xFFFFFFFF)


def node_num(nid):
    try:
        return int(str(nid).lstrip("!"), 16)
    except Exception:
        return 0


def mesh_frame(payload):
    return bytes([0x94, 0xC3, len(payload) >> 8, len(payload) & 0xFF]) + payload


# -- talking to the radio
def mesh_host(h=None):
    if h is None:
        h = mesh_cfg().get("host")
    h = (h or "auto").strip()
    if h.lower() in ("", "auto"):
        try:   # the container's default gateway is the Docker host (nomad1)
            for line in open("/proc/net/route").read().splitlines()[1:]:
                f = line.split()
                if f[1] == "00000000" and int(f[3], 16) & 2:
                    return socket.inet_ntoa(struct.pack("<L", int(f[2], 16)))
        except Exception:
            pass
        return "172.17.0.1"
    return h


def mesh_write(payload):
    s = mesh_rt.get("sock")
    if not s:
        raise OSError("not connected")
    with mesh_send_lock:
        s.sendall(mesh_frame(payload))


def mesh_send_text(to, ch, text):
    pid = random.randint(1, 0x7FFFFFFF)
    data = pb_v(1, MESH_TEXT) + pb_b(2, text)
    pkt = (pb_f32(2, to) + pb_v(3, ch) + pb_b(4, data) + pb_f32(6, pid) +
           pb_v(9, mesh_rt.get("hop_limit") or 3) + pb_v(10, 1))
    mesh_write(pb_b(1, pkt))
    return pid


def mesh_node_name(num):
    n = mesh_rt["nodes"].get(num) or {}
    return n.get("long") or n.get("short") or node_id(num)


def mesh_channel_name(i):
    c = mesh_rt["channels"].get(i)
    if c and c.get("name"):
        return c["name"]
    if i == 0:
        return mesh_rt.get("preset") or "Primary"
    return "Channel %d" % i


def mesh_on_node(d, num=None, hops=None):
    """d is a parsed User message."""
    num = num if num is not None else node_num(pb_s(d, 1))
    if not num:
        return
    n = mesh_rt["nodes"].setdefault(num, {"num": num})
    n["id"] = pb_s(d, 1) or node_id(num)
    n["long"] = pb_s(d, 2) or n.get("long", "")
    n["short"] = pb_s(d, 3) or n.get("short", "")
    if hops is not None:
        n["hops"] = hops


def mesh_handle(payload):
    fr = pb_parse(payload)
    mesh_rt["last_packet"] = now()
    if 3 in fr:                                   # my_info
        mesh_rt["my_num"] = pb1(pb_parse(fr[3][0]), 1, 0)
    if 4 in fr:                                   # node_info
        ni = pb_parse(fr[4][0])
        num = pb1(ni, 1, 0)
        n = mesh_rt["nodes"].setdefault(num, {"num": num})
        if 2 in ni:
            mesh_on_node(pb_parse(ni[2][0]), num)
        lh = pb1(ni, 5)
        if lh:
            n["heard"] = lh
        if 6 in ni:
            n["battery"] = pb1(pb_parse(ni[6][0]), 1)
        if 3 in ni:                               # 1.1.2: last known position from the base radio's node list
            try:
                mesh_on_position(num, pb_parse(ni[3][0]), lh or 0)
            except Exception:
                pass
        if 9 in ni:
            n["hops"] = pb1(ni, 9)
        if 4 in ni:
            n["snr"] = round(struct.unpack("<f", struct.pack("<I", ni[4][0]))[0], 1)
        n["ch"] = pb1(ni, 7, 0)
    if 5 in fr:                                   # config
        cf = pb_parse(fr[5][0])
        if 6 in cf:                               # lora
            lo = pb_parse(cf[6][0])
            mesh_rt["preset"] = MESH_PRESETS.get(pb1(lo, 2, 0), "")
            mesh_rt["hop_limit"] = pb1(lo, 8, 3) or 3
    if 10 in fr:                                  # channel
        chn = pb_parse(fr[10][0])
        idx, role = pb1(chn, 1, 0), pb1(chn, 3, 0)
        name = pb_s(pb_parse(chn[2][0]), 3) if 2 in chn else ""
        if role:
            mesh_rt["channels"][idx] = {"name": name, "role": role}
        else:
            mesh_rt["channels"].pop(idx, None)
    if 13 in fr:                                  # metadata
        mesh_rt["fw"] = pb_s(pb_parse(fr[13][0]), 1)
    if 7 in fr:                                   # config complete
        mesh_rt["connected"] = True
        mesh_rt["error"] = ""
        mesh_rt["help"] = ""
        log("Meshtastic: connected to %s (%s), %d nodes" % (mesh_node_name(mesh_rt["my_num"]), mesh_rt["addr"], len(mesh_rt["nodes"])))
        with lock:
            bump_tick()
    if 2 in fr:
        mesh_packet(pb_parse(fr[2][0]))


def mesh_packet(p):
    frm, to = pb1(p, 1, 0), pb1(p, 2, 0)
    if not 4 in p:
        return                                     # encrypted for someone else
    d = pb_parse(p[4][0])
    port = pb1(d, 1, 0)
    n = mesh_rt["nodes"].setdefault(frm, {"num": frm})
    n["heard"] = int(now())
    if frm and frm != mesh_rt["my_num"]:
        with lock:
            radio_heard(node_id(frm))
    if port == MESH_ROUTING:
        rid = pb1(d, 6, 0)
        err = pb1(pb_parse(pb1(d, 2, b"")), 3, 0) if d.get(2) else 0
        if rid in mesh_pkts:
            mesh_ack(rid, err)
        return
    if port == MESH_NODEINFO:
        try:
            mesh_on_node(pb_parse(pb1(d, 2, b"")), frm)
        except Exception:
            pass
        return
    if port == MESH_POSITION:                       # 1.1.2
        try:
            mesh_on_position(frm, pb_parse(pb1(d, 2, b"")), int(now()))
        except Exception:
            pass
        return
    if port == MESH_TELEMETRY:                      # 1.1.2: battery level
        try:
            dm = pb_parse(pb1(pb_parse(pb1(d, 2, b"")), 2, b""))
            if 1 in dm:
                n["battery"] = pb1(dm, 1)
        except Exception:
            pass
        return
    if port != MESH_TEXT or frm == mesh_rt["my_num"] or pb1(d, 8):   # 8 = emoji reaction: later
        return
    key = (frm, pb1(p, 6, 0))
    if key in mesh_seen:
        return
    mesh_seen.append(key)
    del mesh_seen[:-500]
    text = pb1(d, 2, b"").decode("utf-8", "replace").strip()
    if not text:
        return
    with lock:
        mesh_incoming(frm, to, pb1(p, 3, 0), text)


def mesh_ack(rid, err):
    with lock:
        info = mesh_pkts.pop(rid, None)
        if not info:
            return
        cid, m = find_msg(info["mid"])
        if not m or not m.get("mesh"):
            return
        mm = m["mesh"]
        if err:
            mm["fail"] = mm.get("fail", 0) + 1
            mm["err"] = MESH_ERRORS.get(err, "error %d" % err)
        else:
            mm["ok"] = mm.get("ok", 0) + 1
            if info.get("to"):
                okto = mm.setdefault("okto", [])
                if info["to"] not in okto:
                    okto.append(info["to"])
        done = mm.get("ok", 0) + mm.get("fail", 0)
        if done >= mm.get("n", 1):
            mm["st"] = "fail" if mm.get("fail") else "ok"
        m["mrev"] = state["rev"] + 1
        changed()


class BridgeBusy(Exception):
    """1.2.2: nomad-mesh-bridge 1.0.2 turned us away with a one-line notice."""


BUSY_TAG = b"NOMAD-MESH-BRIDGE BUSY:"


def bridge_notice(buf):
    i = buf.find(BUSY_TAG)
    if i < 0:
        return None
    line = bytes(buf[i + len(BUSY_TAG):]).split(b"\n")[0]
    return line.decode("utf-8", "replace").strip()[:200]


def bridge_trouble(rt, e, name, bridge):
    """1.2.2: a clear status (and which ❓ Help topic explains it) for a failed radio connection."""
    if isinstance(e, BridgeBusy):
        text = str(e)
        if "another program" in text:
            rt["help"] = "meshbusy"
            return ("Another program is using this radio (for example MeshMonitor). Only one program can use a radio "
                    "at a time: stop the other one, or give each its own radio. Trying again now and then.")
        rt["help"] = "meshtrouble"
        return "%s is running, but the radio isn't connected to the NOMAD computer (check the USB cable)." % bridge
    rt["help"] = "meshtrouble"
    if isinstance(e, ConnectionRefusedError):
        return "nothing is listening on %s (is the %s running?)" % (rt["addr"], bridge)
    if isinstance(e, socket.timeout):
        return "%s didn't answer" % rt["addr"]
    return str(e) or e.__class__.__name__


NO_ANSWER_S = 30


def mesh_ago(sec):
    sec = int(max(0, sec))
    return "%d s" % sec if sec < 90 else "%d min" % round(sec / 60) if sec < 5400 else "%.1f h" % (sec / 3600)


def no_answer_check(rt, other):
    """1.2.2: connected to the bridge, but the radio never finished the handshake."""
    if not rt["connected"] and rt["since"] and now() - rt["since"] > NO_ANSWER_S and not rt.get("noanswer"):
        rt["noanswer"] = True
        rt["help"] = "meshtrouble"
        rt["error"] = ("connected to the bridge, but the radio hasn't answered in %d s. Is it a %s radio "
                       "(set up in the wrong box)? Check the radio's firmware." % (NO_ANSWER_S, other))
        log("%s: the radio hasn't answered in %d s (is it a %s radio?)" % (
            "Meshtastic" if other == "MeshCore" else "MeshCore", NO_ANSWER_S, other))


def mesh_worker():
    backoff = 5
    buf = bytearray()
    while True:
        m = mesh_cfg() if state else mesh_defaults()
        if not m.get("enabled"):
            mesh_wake.wait(30)
            mesh_wake.clear()
            continue
        host, port = mesh_host(), int(m.get("port") or 4403)
        mesh_rt.update({"addr": "%s:%d" % (host, port), "connected": False, "nodes": {}, "channels": {}, "fw": "", "noanswer": False})
        gen = mesh_rt["gen"] = mesh_rt["gen"] + 1
        try:
            s = socket.create_connection((host, port), timeout=10)
            s.settimeout(None)
            mesh_rt["sock"] = s
            mesh_rt["since"] = now()
            buf = bytearray()
            mesh_write(pb_v(3, random.randint(1, 0x7FFFFFFF) | 0x10000))   # want_config_id
            last_beat = now()
            while mesh_rt["gen"] == gen and mesh_cfg().get("enabled"):
                r, _, _ = select.select([s], [], [], 2)
                if r:
                    chunk = s.recv(4096)
                    if not chunk:
                        raise OSError("the radio connection closed")
                    buf += chunk
                    busy = bridge_notice(buf)
                    if busy is not None:
                        raise BridgeBusy(busy)
                    while True:
                        i = buf.find(b"\x94\xc3")
                        if i < 0:
                            del buf[:-1]
                            break
                        if i:
                            del buf[:i]           # radio debug text: skip
                        if len(buf) < 4:
                            break
                        ln = (buf[2] << 8) | buf[3]
                        if ln > 512:
                            del buf[:2]
                            continue
                        if len(buf) < 4 + ln:
                            break
                        frame = bytes(buf[4:4 + ln])
                        del buf[:4 + ln]
                        try:
                            mesh_handle(frame)
                        except Exception as e:
                            log("Meshtastic: skipped a packet:", repr(e))
                if now() - last_beat > 300:
                    mesh_write(pb_b(7, b""))              # heartbeat (radios drop idle clients at 15 min)
                    last_beat = now()
                mesh_send_some()
                mesh_timeouts()
                no_answer_check(mesh_rt, "MeshCore")
                if mesh_rt["connected"]:
                    backoff = 5                            # 1.2.2: reset only once the radio answered
        except Exception as e:
            msg = bridge_trouble(mesh_rt, e, "Meshtastic", "nomad-mesh-bridge")
            if mesh_rt["error"] != msg:
                log("Meshtastic:", msg)
            mesh_rt["error"] = msg
        finally:
            was = mesh_rt["connected"]
            try:
                if mesh_rt.get("sock"):
                    mesh_rt["sock"].close()
            except Exception:
                pass
            mesh_rt.update({"sock": None, "connected": False})
            if was:
                with lock:
                    bump_tick()
        if mesh_rt["gen"] != gen or not mesh_cfg().get("enabled"):
            continue                                       # settings changed: reconnect now
        mesh_wake.clear()                                 # 1.2.2: ignore wake-ups from the failed attempt itself
        mesh_wake.wait(backoff)
        mesh_wake.clear()
        backoff = min(300, backoff * 2)


mesh_next_send = [0.0]


def mesh_send_some():
    if not mesh_rt["connected"] or now() < mesh_next_send[0]:
        return
    with lock:
        q = state.setdefault("mesh_out", [])
        if not q:
            return
        item = q.pop(0)
        cid, m = find_msg(item["mid"])
        try:
            pid = mesh_send_text(item["to"], item["ch"], item["text"])
        except Exception as e:
            q.insert(0, item)
            raise
        mesh_next_send[0] = now() + MESH_GAP
        if m and m.get("mesh"):
            mesh_pkts[pid] = {"mid": item["mid"], "t": now(),
                              "to": node_id(item["to"]) if item["to"] != MESH_BCAST else ""}
            if m["mesh"].get("st") == "wait":
                m["mesh"]["st"] = "sent"
                m["mrev"] = state["rev"] + 1
        changed()


def mesh_timeouts():
    late = [k for k, v in mesh_pkts.items() if now() - v["t"] > MESH_ACK_WAIT]
    for k in late:
        mesh_ack(k, 3)


# -- people and radios
def mesh_radios_of(pid, net=None):
    """The radios linked to a person: on one network ("mt"/"mc"), or on both (net=None)."""
    out = []
    for n in ([net] if net else NETS):
        try:
            out += [nid for nid, p in net_cfg(n)["radios"].items() if p == pid]
        except Exception:
            pass
    return out


def radio_map(nid):
    return net_cfg(net_of(nid))["radios"]


def mesh_person_for(num, create=True):
    """Meshtastic: the person for a radio number."""
    n = mesh_rt["nodes"].get(num) or {}
    return radio_person(node_id(num), n.get("long") or "", n.get("short") or "", create)


def radio_person(nid, long_name="", short="", create=True):
    """The person for a radio (either network): matched person, or a radio-only person
    (made the first time it talks)."""
    m = radio_map(nid)
    p = person(m.get(nid))
    if p and not p.get("deleted"):
        return p
    if not create:
        return None
    name = (long_name or short or nid)[:40]
    if any(x["name"].lower() == name.lower() for x in active_people()):
        name = ("%s (%s)" % (name, short or nid[-4:]))[:40]
    used = {x["color"] for x in active_people()}
    p = {"id": new_id(), "name": name, "color": next((c for c in COLORS if c not in used), COLORS[len(state["people"]) % len(COLORS)]),
         "role": "member", "pin_salt": None, "pin_hash": None, "no_pin": True, "created": now(), "last_used": now(),
         "radio_only": nid}
    state["people"].append(p)
    m[nid] = p["id"]
    log("%s: new radio person %s (%s)" % (NET_NAME[net_of(nid)], name, nid))
    return p


def mesh_merge(old, new):
    """Move a radio-only person's messages and chats to a real person. Lock held."""
    for cid, msgs in state["messages"].items():
        touched = False
        for m in msgs:
            if m["from"] == old["id"]:
                m["from"] = new["id"]; touched = True
            for e, who in (m.get("reactions") or {}).items():
                if old["id"] in who:
                    who[:] = [new["id"] if x == old["id"] else x for x in who]
                    touched = True
        rd = state["reads"].get(cid, {})
        if old["id"] in rd:
            rd[new["id"]] = max(rd.pop(old["id"]), rd.get(new["id"], 0))
        if touched:
            c = conv(cid)
            if c:
                c["purge_rev"] = state["rev"] + 1
    for c in list(state["conversations"]):
        if old["id"] not in c.get("members", []):
            continue
        if c["type"] == "dm":
            other = [x for x in c["members"] if x != old["id"]]
            twin = next((x for x in state["conversations"] if x["type"] == "dm" and x["id"] != c["id"]
                         and set(x["members"]) == set(other + [new["id"]])), None)
            if twin:     # they already had a chat: move the messages into it
                state["messages"][twin["id"]] = sorted(state["messages"][twin["id"]] + state["messages"].get(c["id"], []), key=lambda m: m["ts"])
                state["messages"][c["id"]] = []
                twin["purge_rev"] = state["rev"] + 1
                state["conversations"].remove(c)
                state["messages"].pop(c["id"], None)
                state["reads"].pop(c["id"], None)
                continue
        c["members"] = list(dict.fromkeys(new["id"] if x == old["id"] else x for x in c["members"]))
        c["purge_rev"] = state["rev"] + 1
    old["deleted"] = True
    old["merged_into"] = new["id"]


def mesh_match(nid, pid):
    """Admin (or a claim code) says radio nid belongs to person pid ('' = not matched). Lock held."""
    radios = radio_map(nid)
    cur = person(radios.get(nid))
    if pid == "new":                  # keep the radio-only person, as a real person
        if cur and cur.get("radio_only"):
            cur.pop("radio_only", None)
            return cur
        pid = ""
    target = person(pid) if pid else None
    if pid and (not target or target.get("deleted")):
        raise ApiError("Person not found.")
    if target and target.get("radio_only") and target["radio_only"] != nid:
        raise ApiError("Pick a person, not another radio.")
    if not target:
        if cur and not cur.get("radio_only"):
            radios.pop(nid, None)             # unmatch; the radio becomes radio-only next time it talks
        return None
    if cur and cur["id"] != target["id"] and cur.get("radio_only"):
        mesh_merge(cur, target)
    radios[nid] = target["id"]
    return target


def mesh_person_deleted(p):
    for nid in mesh_radios_of(p["id"]):
        radio_map(nid).pop(nid, None)


# -- which chats go over the radio
def conv_mesh(c):
    """None, {"mode": "ch", "ch": n} or {"mode": "radios"}."""
    m = mesh_cfg()
    if not m.get("enabled") or not c:
        return None
    v = m["bridge"].get(c["id"])
    if c["type"] == "dm":
        if v == "off":
            return None
        if any(mesh_radios_of(x, "mt") for x in c["members"]):
            return {"mode": "radios"}
        return None
    if not v or v == "off":
        return None
    if v == "radios" and c["type"] == "group":
        return {"mode": "radios"}
    if isinstance(v, str) and v.startswith("ch") and v[2:].isdigit():
        return {"mode": "ch", "ch": int(v[2:])}
    return None


def conv_net(net, c):
    return mc_conv(c) if net == "mc" else conv_mesh(c)


def conv_mesh_label(c):
    cm = conv_mesh(c)
    if not cm:
        return None
    if cm["mode"] == "ch":
        return {"mode": "ch", "ch": cm["ch"], "name": mesh_channel_name(cm["ch"])}
    return {"mode": "radios"}


def mesh_split(prefix, text, limit=None):
    """Split into parts of at most limit bytes (MESH_PART for Meshtastic), never inside a character."""
    limit = limit or MESH_PART
    whole = (prefix + text).encode("utf-8")
    if len(whole) <= limit:
        return [prefix + text]
    room = max(20, limit - len(prefix.encode("utf-8")) - len("(10/10) "))
    parts, cur = [], ""
    for ch in text:
        if len((cur + ch).encode("utf-8")) > room:
            cut = cur.rfind(" ")
            if cut > room // 2:
                parts.append(cur[:cut]); cur = cur[cut + 1:] + ch
            else:
                parts.append(cur); cur = ch
        else:
            cur += ch
    if cur:
        parts.append(cur)
    n = len(parts)
    return ["(%d/%d) %s%s" % (i + 1, n, prefix, t) for i, t in enumerate(parts)]


def mesh_outgoing(c, sender, msg, forward=False):
    """A message is in a chat: send it over each radio network this chat uses. Lock held.
    - Sent in Nomad Messages: to every network the chat uses.
    - forward=True (1.1.1): it came from a radio as a direct message to the base radio; it's also passed
      on over that same network (the chat's channel, or every other member's radio).
    - 1.2.0: a message that came in over one network is passed on to the other network, if the chat
      uses both. It is never sent back to the network it came from (except as above)."""
    src = {"mesh": "mt", "meshcore": "mc"}.get(msg.get("via"))
    for net in NETS:
        if src == net and not forward:
            continue
        try:
            if net == "mc":
                mc_outgoing(c, sender, msg)
            else:
                mt_outgoing(c, sender, msg)
        except Exception as e:
            log("%s: couldn't queue a message: %r" % (NET_NAME[net], e))


def radio_text(msg):
    text = (msg.get("text") or "").strip()
    np_ = len([x for x in msg.get("pics", []) if not x.get("removed")])
    if np_:
        text = (text + " " if text else "") + ("[📷 picture]" if np_ == 1 else "[📷 %d pictures]" % np_)
    return text


def mt_outgoing(c, sender, msg):
    """Meshtastic part of mesh_outgoing. Lock held."""
    cm = conv_mesh(c)
    if not cm or msg.get("deleted"):
        return
    m = mesh_cfg()
    if is_simple(sender) and not m.get("kids_send"):
        msg["mesh"] = {"st": "kid"}
        return
    text = (msg.get("text") or "").strip()
    np_ = len([x for x in msg.get("pics", []) if not x.get("removed")])
    if np_:
        text = (text + " " if text else "") + ("[📷 picture]" if np_ == 1 else "[📷 %d pictures]" % np_)
    if not text:
        return
    targets = []
    if cm["mode"] == "ch":
        targets.append((MESH_BCAST, cm["ch"], "%s: " % sender["name"]))
    else:
        for pid in c["members"] if c["type"] != "everyone" else []:
            if pid == sender["id"] or pid in m.get("no_radio_send", []):
                continue
            nodes = mesh_radios_of(pid, "mt")
            if not nodes:
                continue
            nid = nodes[0]
            num = node_num(nid)
            pre = "%s: " % sender["name"] if c["type"] == "dm" else "[%s] %s: " % (c.get("name") or "Group", sender["name"])
            targets.append((num, (mesh_rt["nodes"].get(num) or {}).get("ch", 0), pre))
            state.setdefault("mesh_last", {})[nid] = [c["id"], now()]
    if not targets:
        return
    q = state.setdefault("mesh_out", [])
    n = 0
    for to, ch, pre in targets:
        for part in mesh_split(pre, text):
            q.append({"mid": msg["id"], "to": to, "ch": ch, "text": part})
            n += 1
    msg["mesh"] = {"st": "wait", "n": n, "ok": 0, "fail": 0}


def mesh_dm_conv(a, b):
    for c in state["conversations"]:
        if c["type"] == "dm" and set(c["members"]) == {a["id"], b["id"]}:
            return c
    c = {"id": new_id(), "type": "dm", "name": "", "emoji": "", "members": [a["id"], b["id"]],
         "created_by": a["id"], "created": now(), "purge_rev": 0}
    state["conversations"].append(c)
    state["messages"][c["id"]] = []
    state["reads"][c["id"]] = {}
    return c


def mesh_inbox(p):
    """A radio's own chat with the Admins, for messages we can't place anywhere else."""
    c = conv(p.get("mesh_inbox"))
    mem = [a["id"] for a in admins()] + [p["id"]]
    if not c:
        c = {"id": new_id(), "type": "group", "name": "📡 " + p["name"], "emoji": "📡", "members": mem,
             "created_by": None, "created": now(), "purge_rev": 0}
        state["conversations"].append(c)
        state["messages"][c["id"]] = []
        state["reads"][c["id"]] = {}
        p["mesh_inbox"] = c["id"]
    for x in mem:
        if x not in c["members"]:
            c["members"].append(x)
    return c


def mesh_queue_reply(num, text):
    q = state.setdefault("mesh_out", [])
    q.append({"mid": "", "to": num, "ch": (mesh_rt["nodes"].get(num) or {}).get("ch", 0), "text": text[:MESH_PART]})


def radio_reply(nid, text, split=False):
    """A short direct message from the base radio to one radio, on that radio's network. Lock held."""
    if net_of(nid) == "mc":
        parts = mesh_split("", text, MC_PART) if split else [text.encode("utf-8")[:MC_PART].decode("utf-8", "ignore")]
        for t in parts:
            state.setdefault("mc_out", []).append({"mid": "", "to": nid, "ch": None, "text": t})
        mc_wake.set()
    else:
        for t in (mesh_split("", text) if split else [text]):
            mesh_queue_reply(node_num(nid), t)


def mesh_incoming(frm, to, ch, text):
    """Meshtastic: a text came in over the radio. Lock held."""
    direct = to == mesh_rt["my_num"] and to != MESH_BCAST
    n = mesh_rt["nodes"].get(frm) or {}
    radio_incoming(node_id(frm), direct, ch, text, n.get("long") or "", n.get("short") or "")


def radio_incoming(nid, direct, ch, text, long_name="", short=""):
    """A text came in over a radio (either network): a direct message to the base radio, or a message
    heard on channel ch. Lock held."""
    net = net_of(nid)
    m = mesh_cfg()
    c = None
    if direct:
        code = re.sub(r"\D", "", text) if re.fullmatch(r"\s*(link\s*)?\d{4}\s*", text, re.I) else ""
        cl = mesh_claims.get(code)
        if code and cl and cl["exp"] > now():
            p = person(cl["pid"])
            mesh_claims.pop(code, None)
            if p and not p.get("deleted"):
                mesh_match(nid, p["id"])
                radio_reply(nid, "✓ Nomad Messages: this radio is now %s." % p["name"])
                log("%s: %s linked to %s with a code" % (NET_NAME[net], nid, p["name"]))
                changed()
                return
        sender = radio_person(nid, long_name, short)
        low = text.lower()
        if text.startswith("@"):
            for p in sorted(active_people(), key=lambda x: -len(x["name"])):
                if p["id"] != sender["id"] and low[1:].startswith(p["name"].lower()):
                    c = mesh_dm_conv(sender, p)
                    text = text[1 + len(p["name"]):].lstrip(" :,")
                    break
        elif text.startswith("#"):
            for g in sorted([x for x in state["conversations"] if x["type"] in ("group", "everyone")],
                            key=lambda x: -len(x.get("name") or "")):
                gname = (g.get("name") or "").lower()
                if gname and low[1:].startswith(gname) and (g["type"] == "everyone" or sender["id"] in g["members"]):
                    c = g
                    text = text[1 + len(gname):].lstrip(" :,")
                    break
        if not c:
            last = state.get("mesh_last", {}).get(nid)
            if last and now() - last[1] < m.get("reply_min", 60) * 60:
                c = conv(last[0])
                if c and not is_member(c, sender["id"]):
                    c = None
        if not c:
            c = mesh_inbox(sender)
            if now() - mesh_hints.get(nid, 0) > 12 * 3600:
                mesh_hints[nid] = now()
                radio_reply(nid, "Nomad Messages: start with @Name for a person or #Group for a group chat.")
        if not text:
            return
    else:
        key = "ch%d" % ch
        bridge = net_cfg(net)["bridge"]
        c = next((x for x in state["conversations"] if bridge.get(x["id"]) == key and x["type"] in ("everyone", "group")), None)
        if not c:
            return                                  # that channel isn't linked to a chat
        sender = radio_person(nid, long_name, short)
        if c["type"] == "group" and sender["id"] not in c["members"]:
            c["members"].append(sender["id"])
    if direct:
        state.setdefault("mesh_last", {})[nid] = [c["id"], now()]
    msg = {"id": new_id(), "from": sender["id"], "ts": now(), "text": text[:20000], "pics": [],
           "reply_to": None, "edited": False, "deleted": False, "reactions": {}, "mrev": state["rev"] + 1,
           "cid": None, "via": NET_VIA[net], "node": nid}
    state["messages"].setdefault(c["id"], []).append(msg)
    c["last_ts"] = msg["ts"]
    state["reads"].setdefault(c["id"], {})[sender["id"]] = msg["ts"]
    # 1.1.1: a direct message to the base radio also goes to the others in the chat on the same network
    # (their own radios, or the chat's channel). Messages heard on a channel already reached every radio
    # on it. 1.2.0: either way, it's also passed on to the other network if the chat uses both.
    mesh_outgoing(c, sender, msg, forward=direct)
    if direct and c["type"] != "dm":
        state.setdefault("mesh_last", {})[nid] = [c["id"], now()]
    changed()


# -- 1.1.2: radio positions, shared with Nomad Navigator
mesh_pos = {}               # node id "!a1b2c3d4" -> {lat, lon, alt, t, trail: [[t, lat, lon], ...]}
mesh_pos_dirty = [False]


def _s32(v):
    v &= 0xFFFFFFFF
    return v - (1 << 32) if v >= (1 << 31) else v


def _s64(v):
    return v - (1 << 64) if v >= (1 << 63) else v


def mesh_on_position(num, pos, heard):
    """pos is a parsed Meshtastic Position message (latitude_i=1, longitude_i=2 as sfixed32, altitude=3, time=4)."""
    if not num:
        return
    if 1 not in pos or 2 not in pos:
        return
    lat, lon = _s32(pos[1][0]) * 1e-7, _s32(pos[2][0]) * 1e-7
    if (lat == 0 and lon == 0) or not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return
    t = pb1(pos, 4, 0) or heard or int(now())
    if t > now() + 600:                          # a radio with a wrong clock
        t = int(now())
    alt = _s64(pos[3][0]) if 3 in pos else None
    pos_update(node_id(num), lat, lon, alt, t)


def pos_update(nid, lat, lon, alt, t, src=None):
    """Keep a radio's latest position and its trail (either network)."""
    old = mesh_pos.get(nid)
    if old and t < old["t"]:
        return                                   # older than what we have
    trail = old["trail"] if old else []
    if not trail or t - trail[-1][0] >= 600 or abs(trail[-1][1] - lat) + abs(trail[-1][2] - lon) > 0.00015:
        trail.append([int(t), round(lat, 6), round(lon, 6)])
    cut = now() - POS_TRAIL_HOURS * 3600
    trail = [x for x in trail if x[0] >= cut][-500:]
    mesh_pos[nid] = {"lat": round(lat, 6), "lon": round(lon, 6), "alt": alt, "t": int(t), "trail": trail}
    if src:
        mesh_pos[nid]["src"] = src                 # 1.3.0: "asked" (telemetry) or "advert"
    mesh_pos_dirty[0] = True


def mesh_pos_load():
    try:
        with open(POS_FILE, encoding="utf-8") as f:
            d = json.load(f)
        if isinstance(d, dict):
            mesh_pos.update(d)
    except Exception:
        pass


def mesh_pos_worker():
    while True:
        time.sleep(60)
        if mesh_pos_dirty[0]:
            mesh_pos_dirty[0] = False
            try:
                atomic_write(POS_FILE, json.dumps(mesh_pos).encode("utf-8"))
            except Exception as e:
                log("couldn't save radio positions:", e)


def mesh_positions_list():
    m = mesh_cfg()
    out = []
    for nid, p in mesh_pos.items():
        net = net_of(nid)
        if not net_on(net):
            continue
        rm = net_cfg(net)["radios"]
        if net == "mc":
            num = None
            n = mc_rt["contacts"].get(nid) or {}
            n = {"long": n.get("name", ""), "short": ""}
        else:
            num = node_num(nid)
            n = mesh_rt["nodes"].get(num) or {}
        for k in ("long", "short", "battery"):     # remember names and battery for after a restart
            if n.get(k) is not None and n.get(k) != "" and p.get(k) != n[k]:
                p[k] = n[k]
                mesh_pos_dirty[0] = True
        who = person(rm.get(nid))
        if who and who.get("deleted"):
            who = None
        bat = p.get("battery")
        base = (nid == mc_rt.get("self_id")) if net == "mc" else (num == mesh_rt.get("my_num"))
        out.append({"node": nid, "short": p.get("short", ""), "long": p.get("long", "") or (who["name"] if who else nid),
                    "person": who["name"] if who else "", "color": who.get("color", "") if who else "",
                    "lat": p["lat"], "lon": p["lon"], "alt": p.get("alt"), "battery": bat if bat is not None and bat <= 100 else None,
                    "time": p["t"], "trail": p.get("trail", []), "base": base,
                    "network": "meshcore" if net == "mc" else "meshtastic"})
    out.sort(key=lambda x: -x["time"])
    return out


def mesh_public():
    """What every signed-in person needs (state_view)."""
    m = mesh_cfg()
    return {"on": bool(m.get("enabled")), "ok": mesh_rt["connected"], "base": mesh_node_name(mesh_rt["my_num"]) if mesh_rt["my_num"] else "",
            "fw": mesh_rt.get("fw", ""), "kids_send": bool(m.get("kids_send")), "limit": MESH_PART}


def mesh_status(admin=False, me_admin=None):
    m = mesh_cfg()
    out = mesh_public()
    out.update({"addr": mesh_rt["addr"] or "%s:%s" % (mesh_host(), m.get("port")), "error": mesh_rt["error"],
                "since": mesh_rt["since"] if mesh_rt["connected"] else 0, "last_packet": mesh_rt["last_packet"],
                "base_id": node_id(mesh_rt["my_num"]) if mesh_rt["my_num"] else "", "preset": mesh_rt.get("preset", ""),
                "help": "" if mesh_rt["connected"] else mesh_rt.get("help", ""),
                "queue": len(state.get("mesh_out", [])), "waiting_ack": len(mesh_pkts)})
    if admin:
        out["settings"] = {k: m[k] for k in ("enabled", "host", "port", "kids_send", "reply_min")}
        out["settings"]["share"] = dict(m.get("share") or {"enabled": False, "key": ""})
        out["settings"]["catchup"] = dict(m.get("catchup") or {})
        out["mc_on"] = bool(mc_cfg().get("enabled"))
        out["found"] = bridge_found_public()            # 1.3.0: what the automatic bridge found
        out["positions"] = len(mesh_pos)
        out["share_last"] = mesh_rt.get("share_last", 0)
        out["channels"] = [{"ch": i, "name": mesh_channel_name(i), "role": c.get("role")} for i, c in sorted(mesh_rt["channels"].items())]
        nodes = []
        for num, n in mesh_rt["nodes"].items():
            if num == mesh_rt["my_num"] or not num:
                continue
            nid = node_id(num)
            p = person(m["radios"].get(nid))
            nodes.append({"id": nid, "long": n.get("long", ""), "short": n.get("short", ""), "heard": n.get("heard", 0),
                          "battery": n.get("battery"), "hops": n.get("hops"), "snr": n.get("snr"),
                          "pos": (mesh_pos.get(nid) or {}).get("t", 0),
                          "pid": p["id"] if p and not p.get("deleted") else None,
                          "radio_only": bool(p and p.get("radio_only"))})
        for nid, pid in m["radios"].items():       # matched radios not heard since the last connect
            if not any(x["id"] == nid for x in nodes):
                p = person(pid)
                if p and not p.get("deleted"):
                    nodes.append({"id": nid, "long": p["name"] if p.get("radio_only") else "", "short": "", "heard": 0,
                                  "pid": p["id"], "radio_only": bool(p.get("radio_only"))})
        nodes.sort(key=lambda x: (x["pid"] is None, -(x["heard"] or 0)))
        out["nodes"] = nodes[:300]
        out["chats"] = [{"id": c["id"], "type": c["type"], "name": c.get("name") or "", "members": c.get("members", []),
                         "mode": m["bridge"].get(c["id"]) or ("auto" if c["type"] == "dm" else "off"),
                         "now": conv_mesh_label(c)} for c in state["conversations"] if can_view(c, me_admin)]
    return out

# ---------------------------------------------------------------- MeshCore (LoRa radios), new in 1.2.0
# The base radio runs MeshCore's "Companion USB" firmware and is reached through a second
# nomad-mesh-bridge (TCP port 4404 on nomad1). We speak MeshCore's companion protocol: frames to the
# radio start with '<', frames from the radio with '>', then a 2-byte little-endian length.
# One command at a time; replies come back in order. Pushes (0x80 and up) can arrive any time.
MC_PART = 156               # bytes per direct message (MeshCore allows 160)
MC_GAP = 3.0                # seconds between messages we send
MC_ACK_MIN, MC_ACK_MAX = 30, 150
MC_CMD_WAIT = 12            # seconds to wait for the radio to answer a command
MC_TYPES = {1: "Companion", 2: "Repeater", 3: "Room server", 4: "Sensor"}
MC_ERRORS = {1: "not supported", 2: "not a contact on the base radio", 3: "the radio is busy (table full)",
             4: "bad state", 5: "file error", 6: "bad request"}

mc_wake = threading.Event()
mc_send_lock = threading.Lock()
mc_rt = {"connected": False, "sock": None, "error": "", "since": 0, "last_packet": 0, "self_id": "", "self_key": "",
         "name": "", "fw": "", "fw_ver": 0, "max_ch": 8, "contacts": {}, "channels": {}, "addr": "", "gen": 0,
         "freq": 0, "bw": 0, "sf": 0, "cr": 0}
mc_acks = {}                # expected ack code -> {mid, to, t, wait}
mc_cmds = []                # commands waiting to go to the radio: (payload, ctx)
mc_inflight = [None]        # (payload, ctx, sent_at) of the command the radio is answering
mc_next_send = [0.0]


def mc_defaults():
    return {"enabled": False, "host": "auto", "port": 4404, "bridge": {}, "radios": {},
            "positions": {"ask": False, "every_min": 15, "sensors": False},   # 1.3.0: ask radios for their position
            "no_ask": [], "ask_noted": []}


def mc_cfg():
    m = state["settings"].get("meshcore") if state else None
    if not isinstance(m, dict):
        if not state:
            return mc_defaults()
        m = state["settings"]["meshcore"] = mc_defaults()
    for k, v in mc_defaults().items():
        m.setdefault(k, v)
    return m


def mc_id(key_bytes):
    return "mc-" + bytes(key_bytes[:6]).hex()


def mc_name_id(name):
    """A channel sender we only know by name (no contact on the base radio)."""
    return "mcn-" + hashlib.sha1(name.strip().lower().encode("utf-8")).hexdigest()[:10]


def mc_frame(payload):
    return b"<" + struct.pack("<H", len(payload)) + payload


def mc_cmd(payload, ctx=None):
    mc_cmds.append((bytes(payload), ctx or {}))
    mc_wake.set()


def mc_pump():
    """Send the next command if the radio isn't busy with one."""
    if mc_inflight[0]:
        if now() - mc_inflight[0][2] > MC_CMD_WAIT:
            pay, ctx, _ = mc_inflight[0]
            mc_inflight[0] = None
            mc_cmd_failed(ctx, "the radio didn't answer")
        else:
            return
    if not mc_cmds or not mc_rt.get("sock"):
        return
    pay, ctx = mc_cmds.pop(0)
    mc_inflight[0] = (pay, ctx, now())
    with mc_send_lock:
        mc_rt["sock"].sendall(mc_frame(pay))


def mc_cmd_failed(ctx, why):
    if ctx.get("what") == "telem":
        mc_ask_pending[0] = None
        mc_ask_record(ctx.get("nid"), "error")
    if ctx.get("send"):
        with lock:
            mc_mark(ctx["send"], "fail", why)


def mc_parse_contact(f):
    """RESP_CODE_CONTACT / PUSH_CODE_NEW_ADVERT frame -> contact dict."""
    if len(f) < 148:
        return None
    key = bytes(f[1:33])
    name = f[100:132].split(b"\0", 1)[0].decode("utf-8", "replace").strip()
    lat, lon = struct.unpack_from("<ii", f, 136)
    pl = f[35]
    return {"id": mc_id(key), "key": key.hex(), "type": f[33], "name": name,
            "hops": None if pl == 0xFF else (pl & 63), "advert": struct.unpack_from("<I", f, 132)[0],
            "lat": lat / 1e6, "lon": lon / 1e6, "lastmod": struct.unpack_from("<I", f, 144)[0]}


def mc_on_contact(ct, live=False):
    if not ct:
        return
    old = mc_rt["contacts"].get(ct["id"], {})
    if live:
        ct["heard"] = int(now())
    else:
        ct["heard"] = old.get("heard") or (ct["lastmod"] if ct["lastmod"] and ct["lastmod"] <= now() + 600 else 0)
    mc_rt["contacts"][ct["id"]] = ct
    if (ct["lat"] or ct["lon"]) and -90 <= ct["lat"] <= 90 and -180 <= ct["lon"] <= 180:
        t = int(now()) if live else (ct["lastmod"] or ct["advert"] or int(now()))
        if t > now() + 600:
            t = int(now())
        pos_update(ct["id"], ct["lat"], ct["lon"], None, t, "advert")
    if live:
        with lock:
            radio_heard(ct["id"])


def mc_contact_by_name(name):
    low = name.strip().lower()
    for c in mc_rt["contacts"].values():
        if c.get("name", "").strip().lower() == low:
            return c
    return None


def mc_contact_by_prefix(prefix_hex):
    nid = "mc-" + prefix_hex[:12]
    return mc_rt["contacts"].get(nid), nid


# ---------------------------------------------------------------- 1.3.0: asking radios for their position
# MeshCore telemetry requests: the base radio asks one contact at a time (the firmware keeps only one
# pending request). The answer (push 0x8B) carries Cayenne LPP data: battery voltage, and GPS if that
# radio allows location for the base radio (or for anyone).
mc_asks = {}                 # nid -> {"t": asked at, "rt": result at, "result": ..., "fails": n}
mc_ask_now = []              # nids to ask as soon as possible (Locate now / Check my radio)
mc_ask_pending = [None]      # {"nid", "tag", "until"} while waiting for an answer
mc_volts = {}                # nid -> (volts, t)
mc_sensors = {}              # nid -> ({name: value}, t)
ASK_LIMIT_S = 60             # Locate now / Check my radio: once a minute per radio
LPP_SIZES = {0: 1, 1: 1, 2: 2, 3: 2, 100: 4, 101: 2, 102: 1, 103: 2, 104: 1, 112: 2, 113: 6, 115: 2, 116: 2, 117: 2,
             118: 4, 120: 1, 121: 2, 125: 2, 128: 2, 130: 4, 131: 4, 132: 2, 133: 4, 134: 6, 135: 3, 136: 9, 142: 1}
LPP_NAMES = {103: ("temperature", 10.0, "°C"), 104: ("humidity", 2.0, "%"), 115: ("pressure", 10.0, "hPa"),
             101: ("light", 1.0, "lux"), 121: ("altitude", 1.0, "m")}


def lpp_parse(data):
    """Cayenne LPP (big-endian) -> {"gps": (lat, lon, alt) or None, "volts": v or None, "sensors": {...}}"""
    out = {"gps": None, "volts": None, "sensors": {}}
    i = 0
    while i + 2 <= len(data):
        t = data[i + 1]
        n = LPP_SIZES.get(t)
        if n is None or i + 2 + n > len(data):
            break
        v = bytes(data[i + 2:i + 2 + n])
        i += 2 + n
        if t == 136:
            lat = int.from_bytes(v[0:3], "big", signed=True) / 10000.0
            lon = int.from_bytes(v[3:6], "big", signed=True) / 10000.0
            alt = int.from_bytes(v[6:9], "big", signed=True) / 100.0
            if (lat or lon) and -90 <= lat <= 90 and -180 <= lon <= 180:
                out["gps"] = (lat, lon, alt)
        elif t == 116 and out["volts"] is None:
            out["volts"] = int.from_bytes(v, "big") / 100.0
        elif t in LPP_NAMES:
            name, div, unit = LPP_NAMES[t]
            out["sensors"][name] = "%g %s" % (round(int.from_bytes(v, "big", signed=(t in (103, 121))) / div, 1), unit)
    return out


def mc_ask_who():
    """Linked MeshCore radios that may be asked: matched to a real person who hasn't turned it off."""
    m = mc_cfg()
    out = []
    for nid, pid in m["radios"].items():
        if not nid.startswith("mc-"):
            continue
        p = person(pid)
        if not p or p.get("deleted") or p.get("radio_only"):
            continue
        out.append((nid, p, pid not in m.get("no_ask", [])))
    return out


def mc_ask_record(nid, result):
    a = mc_asks.setdefault(nid, {})
    a["rt"] = now()
    a["fails"] = a.get("fails", 0) + 1 if result == "no-answer" else 0
    a["result"] = result


def mc_ask_tick():
    """Called from the MeshCore worker loop. One request at a time."""
    if not mc_rt["connected"]:
        return
    pend = mc_ask_pending[0]
    if pend:
        if now() > pend["until"]:
            mc_ask_pending[0] = None
            mc_ask_record(pend["nid"], "no-answer")
        return
    if mc_inflight[0] or mc_cmds:
        return                                     # the radio is busy with something else
    pos = mc_cfg().get("positions") or {}
    every = max(5, min(240, int(pos.get("every_min") or 15))) * 60
    nid = None
    while mc_ask_now:                              # Locate now / Check my radio first
        cand = mc_ask_now.pop(0)
        if cand in mc_rt["contacts"]:
            nid = cand
            break
        mc_ask_record(cand, "not-contact")
    if not nid and pos.get("ask"):
        due = []
        for cand, p, allowed in mc_ask_who():
            if not allowed:
                continue
            last = mc_asks.get(cand, {}).get("t", 0)
            if now() - last < every:
                continue
            if cand not in mc_rt["contacts"]:
                if mc_asks.get(cand, {}).get("result") != "not-contact" or now() - last >= every:
                    mc_asks.setdefault(cand, {})["t"] = now()
                    mc_ask_record(cand, "not-contact")
                continue
            due.append((last, cand))
        if due:
            nid = min(due)[1]
    if not nid:
        return
    c = mc_rt["contacts"][nid]
    mc_asks.setdefault(nid, {})["t"] = now()
    mc_ask_pending[0] = {"nid": nid, "tag": None, "until": now() + 20}
    mc_cmd(bytes([39, 0, 0, 0]) + bytes.fromhex(c["key"]), {"what": "telem", "nid": nid})


def mc_on_telemetry(f):
    """Push 0x8B: [0x8B, 0, pubkey prefix (6), LPP data]."""
    if len(f) < 8:
        return
    prefix = bytes(f[2:8]).hex()
    c, nid = mc_contact_by_prefix(prefix)
    pend = mc_ask_pending[0]
    if pend and pend["nid"] == nid:
        mc_ask_pending[0] = None
    d = lpp_parse(f[8:])
    t = int(now())
    if c:
        c["heard"] = t
    if d["volts"] is not None:
        mc_volts[nid] = (d["volts"], t)
    if d["sensors"] and (mc_cfg().get("positions") or {}).get("sensors"):
        mc_sensors[nid] = (d["sensors"], t)
    if d["gps"]:
        lat, lon, alt = d["gps"]
        pos_update(nid, lat, lon, alt, t, "asked")
        mc_ask_record(nid, "ok")
    else:
        mc_ask_record(nid, "no-gps")
    with lock:
        radio_heard(nid)


def mc_ask_info(nid):
    a = mc_asks.get(nid) or {}
    p = mesh_pos.get(nid) or {}
    v = mc_volts.get(nid)
    sens = mc_sensors.get(nid)
    return {"result": a.get("result", ""), "rt": int(a.get("rt", 0)), "asked": int(a.get("t", 0)),
            "fails": a.get("fails", 0), "waiting": bool(mc_ask_pending[0] and mc_ask_pending[0]["nid"] == nid),
            "pos_t": p.get("t", 0), "pos_src": p.get("src", ""), "alt": p.get("alt"),
            "volts": v[0] if v else None, "sensors": sens[0] if sens else {}}


def mc_radio_owner(nid):
    return mc_cfg()["radios"].get(nid)


def mc_ask_queue(nid):
    """Locate now / Check my radio. Returns an error text, or ''."""
    if not mc_rt["connected"]:
        return "The MeshCore base radio isn't connected."
    if now() - mc_asks.get(nid, {}).get("t", 0) < ASK_LIMIT_S or nid in mc_ask_now:
        return "That radio was just asked. Wait a minute, then try again."
    if nid not in mc_ask_now:
        mc_ask_now.append(nid)
    mc_wake.set()
    return ""


# ---------------------------------------------------------------- 1.3.0: what the automatic bridge found
BRIDGE_STATUS_PORT = int(os.environ.get("BRIDGE_STATUS_PORT", "4405"))
bridge_found = {"t": 0, "data": None, "error": ""}


def bridge_status_poll(force=False):
    """nomad-mesh-bridge 1.1.0 (automatic) answers on port 4405 with what it found. Older bridges don't."""
    if not force and now() - bridge_found["t"] < 20:
        return bridge_found
    bridge_found["t"] = now()
    mc_, mt_ = mc_cfg(), mesh_cfg()               # the bridge runs where the radios' boxes point
    h = mc_.get("host") if mc_.get("enabled") else (mt_.get("host") if mt_.get("enabled") else "auto")
    host = mesh_host(h)
    try:
        s = socket.create_connection((host, BRIDGE_STATUS_PORT), timeout=2)
        s.settimeout(2)
        d = b""
        while b"\n" not in d and len(d) < 8192:
            c = s.recv(4096)
            if not c:
                break
            d += c
        s.close()
        tag = b"NOMAD-MESH-BRIDGE STATUS: "
        if not d.startswith(tag):
            raise ValueError("not a bridge")
        bridge_found["data"] = json.loads(d[len(tag):].split(b"\n")[0].decode("utf-8"))
        bridge_found["error"] = ""
    except Exception as e:
        bridge_found["data"] = None
        bridge_found["error"] = str(e) or e.__class__.__name__
    return bridge_found


def bridge_found_public():
    d = bridge_status_poll()["data"]
    if not d:
        return None
    out = {"bridge": d.get("bridge", ""), "mode": d.get("mode", "")}
    for k in ("mt", "mc"):
        x = d.get(k) or {}
        out[k] = {"port": x.get("port"), "radio": x.get("radio"), "name": x.get("name"), "in_use": bool(x.get("in_use"))}
    out["spare"] = d.get("spare") or []
    out["unknown"] = d.get("unknown") or []
    return out


def mc_handle(f):
    if not f:
        return
    code = f[0]
    mc_rt["last_packet"] = now()
    if code >= 0x80:                                   # pushes
        if code == 0x83:                               # messages waiting
            if not any(p[0][:1] == b"\x0a" for p in mc_cmds):
                mc_cmd(b"\x0a")
        elif code == 0x8B:                             # 1.3.0: a telemetry answer
            mc_on_telemetry(f)
        elif code == 0x82 and len(f) >= 5:             # a direct message was delivered
            mc_ack(struct.unpack_from("<I", f, 1)[0], True)
        elif code == 0x8A:                             # a new radio's advert
            mc_on_contact(mc_parse_contact(f), live=True)
        elif code in (0x80, 0x81) and len(f) >= 33:    # advert from a known radio / its path changed
            nid = mc_id(f[1:33])
            c = mc_rt["contacts"].get(nid)
            if c:
                c["heard"] = int(now())
            with lock:
                radio_heard(nid)
            mc_cmd(b"\x1e" + bytes(f[1:33]), {"what": "contact"})   # refresh name, position and hops
        return
    cur = mc_inflight[0]
    ctx = cur[1] if cur else {}
    done = True
    if code == 13:                                     # device info
        mc_rt["fw_ver"] = f[1] if len(f) > 1 else 0
        if len(f) >= 4 and f[1] >= 3:
            mc_rt["max_ch"] = max(1, min(40, f[3] or 8))
        if len(f) >= 80:
            mc_rt["fw"] = f[60:80].split(b"\0", 1)[0].decode("utf-8", "replace").strip()
        for i in range(mc_rt["max_ch"]):
            mc_cmd(bytes([31, i]), {"what": "channel", "ch": i})
    elif code == 5:                                    # self info
        if len(f) >= 58:
            mc_rt["self_key"] = bytes(f[4:36]).hex()
            mc_rt["self_id"] = mc_id(f[4:36])
            mc_rt["freq"], mc_rt["bw"] = struct.unpack_from("<II", f, 48)
            mc_rt["sf"], mc_rt["cr"] = f[56], f[57]
            mc_rt["name"] = f[58:].split(b"\0", 1)[0].decode("utf-8", "replace").strip()
            lat, lon = struct.unpack_from("<ii", f, 36)
            if lat or lon:
                pos_update(mc_rt["self_id"], lat / 1e6, lon / 1e6, None, int(now()))
    elif code == 2:                                    # contacts start
        done = False
    elif code == 3:                                    # a contact
        mc_on_contact(mc_parse_contact(f))
        done = ctx.get("what") != "contacts"
    elif code == 4:                                    # end of contacts
        if not mc_rt["connected"]:
            mc_rt["connected"] = True
            mc_rt["error"] = ""
            mc_rt["help"] = ""
            log("MeshCore: connected to %s (%s), %d contacts" % (mc_rt["name"] or "the base radio", mc_rt["addr"], len(mc_rt["contacts"])))
            with lock:
                bump_tick()
        mc_cmd(b"\x0a")                                # collect anything that came in while we were away
    elif code == 18:                                   # channel info
        if len(f) >= 50:
            i = f[1]
            name = f[2:34].split(b"\0", 1)[0].decode("utf-8", "replace").strip()
            secret = bytes(f[34:50])
            if name or any(secret):
                mc_rt["channels"][i] = {"name": name or ("Channel %d" % i)}
            else:
                mc_rt["channels"].pop(i, None)
    elif code == 6 and ctx.get("what") == "telem":    # 1.3.0: telemetry request sent
        pend = mc_ask_pending[0]
        if pend and pend["nid"] == ctx.get("nid") and len(f) >= 10:
            est = struct.unpack_from("<I", f, 6)[0] / 1000.0
            pend["tag"] = bytes(f[2:6]).hex()
            pend["until"] = now() + min(60, max(8, est + 10))
    elif code == 6:                                    # a direct message went out
        if ctx.get("send") and len(f) >= 10:
            ack, wait = struct.unpack_from("<II", f, 2)
            wait = min(MC_ACK_MAX, max(MC_ACK_MIN, wait / 1000.0 * 1.5))
            mc_acks[ack] = {"mid": ctx["send"]["mid"], "to": ctx["send"]["to"], "t": now(), "wait": wait}
            with lock:
                mc_mark(ctx["send"], "sent")
    elif code == 0:                                    # OK
        if ctx.get("send"):                            # channel message sent (no delivery confirmation)
            with lock:
                mc_mark(ctx["send"], "chsent")
    elif code == 1:                                    # error
        err = f[1] if len(f) > 1 else 0
        if ctx.get("what") == "telem":
            pend = mc_ask_pending[0]
            if pend and pend["nid"] == ctx.get("nid"):
                mc_ask_pending[0] = None
            mc_ask_record(ctx.get("nid"), "not-contact" if err == 2 else "error")
        elif ctx.get("what") == "channel":
            mc_rt["channels"].pop(ctx.get("ch"), None)
        elif ctx.get("send"):
            why = MC_ERRORS.get(err, "error %d" % err)
            if err == 2:
                why += " yet: send an Advert from that radio"
            with lock:
                mc_mark(ctx["send"], "fail", why)
    elif code in (16, 7):                              # a direct message
        mc_on_dm(f, code == 16)
        mc_cmd(b"\x0a")
    elif code in (17, 8):                              # a channel message
        mc_on_channel(f, code == 17)
        mc_cmd(b"\x0a")
    elif code in (10, 9, 15):                          # no more messages / time / disabled
        pass
    else:
        done = cur is not None
    if done:
        mc_inflight[0] = None


def mc_on_dm(f, v3):
    i = 4 if v3 else 1
    if len(f) < i + 12:
        return
    prefix = bytes(f[i:i + 6]).hex()
    ttype = f[i + 7]
    j = i + 12 + (4 if ttype == 2 else 0)
    if ttype not in (0, 2):
        return                                         # CLI data from a repeater: not a chat message
    text = bytes(f[j:]).decode("utf-8", "replace").strip("\0").strip()
    c, nid = mc_contact_by_prefix(prefix)
    if c:
        c["heard"] = int(now())
    if not text:
        return
    with lock:
        radio_heard(nid)
        radio_incoming(nid, True, None, text, (c or {}).get("name", ""), "")


def mc_on_channel(f, v3):
    i = 4 if v3 else 1
    if len(f) < i + 7:
        return
    ch = f[i]
    text = bytes(f[i + 7:]).decode("utf-8", "replace").strip("\0").strip()
    name, _, body = text.partition(": ")
    if not body:                                       # no "Name: " in front
        name, body = "", text
    name, body = name.strip()[:32], body.strip()
    if not body or (name and name == mc_rt.get("name")):
        return
    c = mc_contact_by_name(name) if name else None
    nid = c["id"] if c else mc_name_id(name or "someone")
    if c:
        c["heard"] = int(now())
    with lock:
        radio_heard(nid)
        radio_incoming(nid, False, ch, body, (c or {}).get("name") or name or "MeshCore radio", "")


def mc_mark(item, st, why=""):
    """Update a message's MeshCore marks. Lock held."""
    if not item.get("mid"):
        return
    cid, m = find_msg(item["mid"])
    if not m or not m.get("mcore"):
        return
    mm = m["mcore"]
    if st == "sent":
        if mm.get("st") == "wait":
            mm["st"] = "sent"
    elif st == "chsent":
        mm["chsent"] = mm.get("chsent", 0) + 1
        if mm.get("st") == "wait":
            mm["st"] = "sent"
        mc_done(mm)
    elif st == "ok":
        mm["ok"] = mm.get("ok", 0) + 1
        if item.get("to"):
            okto = mm.setdefault("okto", [])
            if item["to"] not in okto:
                okto.append(item["to"])
        mc_done(mm)
    elif st == "fail":
        mm["fail"] = mm.get("fail", 0) + 1
        mm["err"] = why
        mc_done(mm)
    m["mrev"] = state["rev"] + 1
    changed()


def mc_done(mm):
    done = mm.get("ok", 0) + mm.get("fail", 0) + mm.get("chsent", 0)
    if done >= mm.get("n", 1):
        mm["st"] = "fail" if mm.get("fail") else ("ok" if mm.get("ok") and not mm.get("chsent") else "sent")


def mc_ack(code, ok):
    info = mc_acks.pop(code, None)
    if not info:
        return
    with lock:
        mc_mark(info, "ok" if ok else "fail", "" if ok else "no delivery confirmation")


def mc_timeouts():
    for k, v in list(mc_acks.items()):
        if now() - v["t"] > v["wait"]:
            mc_acks.pop(k, None)
            with lock:
                mc_mark(v, "fail", "no delivery confirmation")


def mc_send_some():
    if not mc_rt["connected"] or now() < mc_next_send[0] or mc_inflight[0] or mc_cmds:
        return
    with lock:
        q = state.setdefault("mc_out", [])
        if not q:
            return
        item = q.pop(0)
        changed()
    data = item["text"].encode("utf-8")
    ts = struct.pack("<I", int(now()))
    if item.get("ch") is not None:                     # channel message: the radio puts its own name in front
        mc_cmd(bytes([3, 0, item["ch"]]) + ts + data[:MC_PART + 4], {"send": item})
    else:
        c, _ = mc_contact_by_prefix(item["to"][3:])
        if not c:
            with lock:
                mc_mark(item, "fail", MC_ERRORS[2] + " yet: send an Advert from that radio")
            return
        mc_cmd(bytes([2, 0, 0]) + ts + bytes.fromhex(item["to"][3:15]) + data[:MC_PART + 4], {"send": item})
    mc_next_send[0] = now() + MC_GAP


def mc_worker():
    backoff = 5
    while True:
        m = mc_cfg()
        if not m.get("enabled"):
            mc_wake.wait(30)
            mc_wake.clear()
            continue
        host, port = mesh_host(m.get("host")), int(m.get("port") or 4404)
        mc_rt.update({"addr": "%s:%d" % (host, port), "connected": False, "contacts": {}, "channels": {}, "fw": "", "noanswer": False})
        gen = mc_rt["gen"] = mc_rt["gen"] + 1
        del mc_cmds[:]
        mc_inflight[0] = None
        mc_ask_pending[0] = None
        try:
            s = socket.create_connection((host, port), timeout=10)
            s.settimeout(None)
            mc_rt["sock"] = s
            mc_rt["since"] = now()
            buf = bytearray()
            mc_cmd(bytes([22, 3]))                                   # device query (protocol version 3)
            mc_cmd(b"\x01" + b"\0" * 7 + b"Nomad Messages")          # app start -> self info
            mc_cmd(b"\x06" + struct.pack("<I", int(now())))          # set the radio's clock
            mc_cmd(b"\x04", {"what": "contacts"})                    # contacts
            last_beat = now()
            while mc_rt["gen"] == gen and mc_cfg().get("enabled"):
                mc_pump()
                r, _, _ = select.select([s], [], [], 0.5)
                if r:
                    chunk = s.recv(4096)
                    if not chunk:
                        raise OSError("the radio connection closed")
                    buf += chunk
                    busy = bridge_notice(buf)
                    if busy is not None:
                        raise BridgeBusy(busy)
                    while True:
                        i = buf.find(b">")
                        if i < 0:
                            del buf[:]
                            break
                        if i:
                            del buf[:i]                     # radio debug text: skip
                        if len(buf) < 3:
                            break
                        ln = buf[1] | (buf[2] << 8)
                        if ln == 0 or ln > 300:
                            del buf[:1]
                            continue
                        if len(buf) < 3 + ln:
                            break
                        frame = bytes(buf[3:3 + ln])
                        del buf[:3 + ln]
                        try:
                            mc_handle(frame)
                        except Exception as e:
                            log("MeshCore: skipped a frame:", repr(e))
                if now() - last_beat > 120 and not mc_cmds and not mc_inflight[0]:
                    mc_cmd(b"\x05")                                  # keep-alive: ask the radio's time
                    last_beat = now()
                mc_send_some()
                mc_timeouts()
                no_answer_check(mc_rt, "Meshtastic")
                mc_ask_tick()
                if mc_rt["connected"]:
                    backoff = 5                            # 1.2.2: reset only once the radio answered
        except Exception as e:
            msg = bridge_trouble(mc_rt, e, "MeshCore", "MeshCore nomad-mesh-bridge (nomad-mesh-bridge-meshcore)")
            if mc_rt["error"] != msg:
                log("MeshCore:", msg)
            mc_rt["error"] = msg
        finally:
            was = mc_rt["connected"]
            try:
                if mc_rt.get("sock"):
                    mc_rt["sock"].close()
            except Exception:
                pass
            mc_rt.update({"sock": None, "connected": False})
            lost = ([mc_inflight[0][1]] if mc_inflight[0] else []) + [c for _, c in mc_cmds]
            mc_inflight[0] = None
            del mc_cmds[:]
            back = [c["send"] for c in lost if c.get("send")]
            if back:
                with lock:
                    state["mc_out"] = back + state.get("mc_out", [])
            if was:
                with lock:
                    bump_tick()
        if mc_rt["gen"] != gen or not mc_cfg().get("enabled"):
            continue
        mc_wake.clear()                                 # 1.2.2: ignore wake-ups from the failed attempt itself
        mc_wake.wait(backoff)
        mc_wake.clear()
        backoff = min(300, backoff * 2)


def mc_ch_limit():
    """A channel message carries the base radio's name in front ("Camp Base: …")."""
    return max(40, 158 - len((mc_rt.get("name") or "MeshCore base").encode("utf-8")) - 2)


def mc_conv(c):
    """MeshCore: None, {"mode": "ch", "ch": n} or {"mode": "radios"}."""
    m = mc_cfg()
    if not m.get("enabled") or not c:
        return None
    v = m["bridge"].get(c["id"])
    if c["type"] == "dm":
        if v == "off":
            return None
        if any(mesh_radios_of(x, "mc") for x in c["members"]):
            return {"mode": "radios"}
        return None
    if not v or v == "off":
        return None
    if v == "radios" and c["type"] == "group":
        return {"mode": "radios"}
    if isinstance(v, str) and v.startswith("ch") and v[2:].isdigit():
        return {"mode": "ch", "ch": int(v[2:])}
    return None


def mc_channel_name(i):
    c = mc_rt["channels"].get(i)
    if c and c.get("name"):
        return c["name"]
    return "Public" if i == 0 else "Channel %d" % i


def mc_label(c):
    cm = mc_conv(c)
    if not cm:
        return None
    if cm["mode"] == "ch":
        return {"mode": "ch", "ch": cm["ch"], "name": mc_channel_name(cm["ch"])}
    return {"mode": "radios"}


def mc_outgoing(c, sender, msg):
    """MeshCore part of mesh_outgoing. Lock held."""
    cm = mc_conv(c)
    if not cm or msg.get("deleted"):
        return
    m = mesh_cfg()
    if is_simple(sender) and not m.get("kids_send"):
        msg["mcore"] = {"st": "kid"}
        return
    text = radio_text(msg)
    if not text:
        return
    items = []
    if cm["mode"] == "ch":
        for part in mesh_split("%s: " % sender["name"], text, mc_ch_limit()):
            items.append({"mid": msg["id"], "to": None, "ch": cm["ch"], "text": part})
    else:
        for pid in c["members"] if c["type"] != "everyone" else []:
            if pid == sender["id"] or pid in m.get("no_radio_send", []):
                continue
            rs = mesh_radios_of(pid, "mc")
            if not rs:
                continue
            nid = rs[0]
            pre = "%s: " % sender["name"] if c["type"] == "dm" else "[%s] %s: " % (c.get("name") or "Group", sender["name"])
            for part in mesh_split(pre, text, MC_PART):
                items.append({"mid": msg["id"], "to": nid, "ch": None, "text": part})
            state.setdefault("mesh_last", {})[nid] = [c["id"], now()]
    if not items:
        return
    state.setdefault("mc_out", []).extend(items)
    msg["mcore"] = {"st": "wait", "n": len(items), "ok": 0, "fail": 0}
    mc_wake.set()


def mc_public():
    m = mc_cfg()
    return {"on": bool(m.get("enabled")), "ok": mc_rt["connected"], "base": mc_rt.get("name") or "",
            "fw": mc_rt.get("fw", ""), "limit": MC_PART, "ch_limit": mc_ch_limit()}


def mc_status(admin=False, me_admin=None):
    m = mc_cfg()
    out = mc_public()
    out.update({"addr": mc_rt["addr"] or "%s:%s" % (mesh_host(m.get("host")), m.get("port")), "error": mc_rt["error"],
                "since": mc_rt["since"] if mc_rt["connected"] else 0, "last_packet": mc_rt["last_packet"],
                "base_id": mc_rt.get("self_id", ""), "queue": len(state.get("mc_out", [])), "waiting_ack": len(mc_acks),
                "help": "" if mc_rt["connected"] else mc_rt.get("help", ""),
                "radio": {"freq": mc_rt.get("freq", 0) / 1000.0, "bw": mc_rt.get("bw", 0) / 1000.0, "sf": mc_rt.get("sf", 0), "cr": mc_rt.get("cr", 0)}})
    if admin:
        out["settings"] = {k: m[k] for k in ("enabled", "host", "port")}
        pos = m.get("positions") or {}
        who = mc_ask_who()
        out["positions"] = {"ask": bool(pos.get("ask")), "every_min": int(pos.get("every_min") or 15),
                            "sensors": bool(pos.get("sensors")),
                            "radios": sum(1 for _, _, a in who if a),
                            "working": sum(1 for nid, _, a in who if a and (mc_asks.get(nid) or {}).get("result") == "ok")}
        out["found"] = bridge_found_public()
        out["channels"] = [{"ch": i, "name": c.get("name", "")} for i, c in sorted(mc_rt["channels"].items())]
        out["max_ch"] = mc_rt.get("max_ch", 8)
        nodes = []
        for nid, c in mc_rt["contacts"].items():
            p = person(m["radios"].get(nid))
            nodes.append({"id": nid, "long": c.get("name", ""), "short": MC_TYPES.get(c.get("type"), ""), "type": c.get("type"),
                          "heard": max(c.get("heard") or 0, state.get("radio_seen", {}).get(nid, 0)), "hops": c.get("hops"),
                          "battery": None, "pos": (mesh_pos.get(nid) or {}).get("t", 0),
                          "pid": p["id"] if p and not p.get("deleted") else None, "radio_only": bool(p and p.get("radio_only")),
                          "ask": mc_ask_info(nid),
                          "ask_off": bool(p and p["id"] in m.get("no_ask", []))})
        for nid, pid in m["radios"].items():           # matched radios that aren't contacts right now
            if nid not in mc_rt["contacts"]:
                p = person(pid)
                if p and not p.get("deleted"):
                    nodes.append({"id": nid, "long": p["name"] if p.get("radio_only") else "", "short": "name only" if nid.startswith("mcn-") else "",
                                  "heard": state.get("radio_seen", {}).get(nid, 0), "pid": p["id"], "radio_only": bool(p.get("radio_only")),
                                  "ask": mc_ask_info(nid), "ask_off": p["id"] in m.get("no_ask", []), "not_contact": True})
        nodes.sort(key=lambda x: (x["pid"] is None, x.get("type") not in (None, 1), -(x["heard"] or 0)))
        out["nodes"] = nodes[:300]
        out["chats"] = [{"id": c["id"], "type": c["type"], "name": c.get("name") or "", "members": c.get("members", []),
                         "mode": m["bridge"].get(c["id"]) or ("auto" if c["type"] == "dm" else "off"),
                         "now": mc_label(c)} for c in state["conversations"] if can_view(c, me_admin)]
    return out


# ---------------------------------------------------------------- catch-up (1.2.0, both networks)
def radio_heard(nid):
    """A radio was heard just now. If it was away long enough and catch-up is on, send it what it missed.
    Lock held."""
    seen = state.setdefault("radio_seen", {})
    prev = seen.get(nid, 0)
    t = now()
    seen[nid] = t
    cu = mesh_cfg().get("catchup") or {}
    if not cu.get("enabled") or not prev:
        return
    away = max(5, int(cu.get("away_min") or 30)) * 60
    if t - prev < away or t - state.setdefault("catchup_at", {}).get(nid, 0) < away:
        return
    p = person(radio_map(nid).get(nid))
    if not p or p.get("deleted") or p["id"] in mesh_cfg().get("no_radio_send", []):
        return
    try:
        catchup_send(nid, p, prev, cu)
    except Exception as e:
        log("catch-up for %s failed: %r" % (nid, e))


def catchup_items(nid, p, since, cu):
    net = net_of(nid)
    key = NET_KEY[net]
    oldest = max(since, now() - max(1, int(cu.get("hours") or 2)) * 3600)
    found = []
    for c in state["conversations"]:
        if not is_member(c, p["id"]) or not conv_net(net, c):
            continue
        for msg in state["messages"].get(c["id"], []):
            if msg["ts"] <= oldest or msg["from"] == p["id"] or msg.get("deleted"):
                continue
            mm = msg.get(key)
            if not mm or mm.get("st") == "kid" or nid in mm.get("okto", []):
                continue                               # didn't go over this radio network, or already delivered
            found.append((msg["ts"], c, msg))
    found.sort(key=lambda x: x[0])
    return found


def catchup_send(nid, p, since, cu):
    found = catchup_items(nid, p, since, cu)
    if not found:
        return
    state["catchup_at"][nid] = now()
    mx = max(1, min(50, int(cu.get("max") or 10)))
    total = len(found)
    radio_reply(nid, "📬 You missed %d message%s" % (total, "" if total == 1 else "s"))
    for ts, c, msg in found[-mx:] if total > mx else found:
        who = person(msg["from"])
        name = who["name"] if who else "Someone"
        pre = "%s: " % name if c["type"] == "dm" else "[%s] %s: " % ("Everyone" if c["type"] == "everyone" else (c.get("name") or "Group"), name)
        radio_reply(nid, pre + radio_text(msg), split=True)
    if total > mx:
        radio_reply(nid, "…and %d more: open Nomad Messages" % (total - mx))
    log("%s: caught up %s (%s) with %d of %d messages" % (NET_NAME[net_of(nid)], p["name"], nid, min(total, mx), total))


class MeshApi:
    def GET_admin_mesh(self, q):
        return mesh_status(True, self.admin(q))

    def POST_admin_mesh(self, q):
        me = self.admin(q)
        b = self.body_json()
        m = mesh_cfg()
        reconnect = False
        if "enabled" in b:
            on = bool(b["enabled"])
            if on and not m["enabled"]:
                ev = next((c for c in state["conversations"] if c["type"] == "everyone"), None)
                if ev and ev["id"] not in m["bridge"]:
                    m["bridge"][ev["id"]] = "ch0"      # Everyone ↔ the radio's primary channel to start
            reconnect = reconnect or on != m["enabled"]
            m["enabled"] = on
        if "host" in b:
            h_ = (b["host"] or "auto").strip()[:100]
            if not re.fullmatch(r"[A-Za-z0-9.\-:\[\]]+", h_):
                raise ApiError("Type an address like auto, 172.17.0.1 or 192.168.1.20.")
            reconnect = reconnect or h_ != m["host"]
            m["host"] = h_
        if "port" in b:
            pt = int(b["port"] or 4403)
            if not 1 <= pt <= 65535:
                raise ApiError("The port must be from 1 to 65535.")
            reconnect = reconnect or pt != m["port"]
            m["port"] = pt
        if "kids_send" in b:
            m["kids_send"] = bool(b["kids_send"])
        if "share" in b:                          # 1.1.2: share radio positions with Nomad Navigator
            sh = m.setdefault("share", {"enabled": False, "key": ""})
            if "key" in b["share"]:
                k = str(b["share"]["key"] or "").strip()
                if k and not re.fullmatch(r"[A-Za-z0-9_\-]{8,128}", k):
                    raise ApiError("The key must be 8 to 128 letters and numbers (no spaces).")
                sh["key"] = k
            if "enabled" in b["share"]:
                if b["share"]["enabled"] and not sh.get("key"):
                    raise ApiError("Make a key first (press Make one), then tick the box.")
                sh["enabled"] = bool(b["share"]["enabled"])
        if "reply_min" in b:
            v = int(b["reply_min"] or 0)
            if v < 1 or v > 1440:
                raise ApiError("Type a number of minutes from 1 to 1440.")
            m["reply_min"] = v
        if "catchup" in b:                         # 1.2.0: catch up radios that come back in range
            cu = m.setdefault("catchup", dict(mesh_defaults()["catchup"]))
            x = b["catchup"]
            for k, lo, hi, what in (("away_min", 5, 1440, "minutes"), ("max", 1, 50, "messages"), ("hours", 1, 72, "hours")):
                if k in x:
                    v = int(x[k] or 0)
                    if not lo <= v <= hi:
                        raise ApiError("Type %s from %d to %d." % (what, lo, hi))
                    cu[k] = v
            if "enabled" in x:
                cu["enabled"] = bool(x["enabled"])
        if "bridge" in b:
            c = conv(b["bridge"].get("conv"))
            mode = b["bridge"].get("mode") or "off"
            if not c or not can_view(c, me):
                raise ApiError("Conversation not found.")
            ok = ["off"] + ["ch%d" % i for i in range(8)]
            if c["type"] == "group":
                ok.append("radios")
            if c["type"] == "dm":
                ok = ["auto", "off"]
            if mode not in ok:
                raise ApiError("That choice doesn't fit this chat.")
            if mode.startswith("ch"):
                for k, v in list(m["bridge"].items()):
                    if v == mode and k != c["id"]:
                        m["bridge"][k] = "off"   # one chat per channel
            if mode == "auto":
                m["bridge"].pop(c["id"], None)
            else:
                m["bridge"][c["id"]] = mode
        if "match" in b:
            nid = (b["match"].get("node") or "").strip()
            if not re.fullmatch(r"![0-9a-f]{8}", nid):
                raise ApiError("Radio not found.")
            mesh_match(nid, b["match"].get("pid") or "")
        changed()
        if reconnect:
            mesh_rt["gen"] += 1
            mesh_rt["error"] = ""
            mesh_wake.set()
        return {"ok": True}

    def GET_admin_meshcore(self, q):
        return mc_status(True, self.admin(q))

    def POST_admin_meshcore(self, q):
        me = self.admin(q)
        b = self.body_json()
        m = mc_cfg()
        reconnect = False
        if "enabled" in b:
            on = bool(b["enabled"])
            reconnect = reconnect or on != m["enabled"]
            m["enabled"] = on
        if "host" in b:
            h_ = (b["host"] or "auto").strip()[:100]
            if not re.fullmatch(r"[A-Za-z0-9.\-:\[\]]+", h_):
                raise ApiError("Type an address like auto, 172.17.0.1 or 192.168.1.20.")
            reconnect = reconnect or h_ != m["host"]
            m["host"] = h_
        if "port" in b:
            pt = int(b["port"] or 4404)
            if not 1 <= pt <= 65535:
                raise ApiError("The port must be from 1 to 65535.")
            if pt == mesh_cfg().get("port") and mesh_cfg().get("enabled") and mesh_host(m["host"]) == mesh_host():
                raise ApiError("Port %d is Meshtastic's. MeshCore's bridge uses its own port (4404 to start)." % pt)
            reconnect = reconnect or pt != m["port"]
            m["port"] = pt
        if "bridge" in b:
            c = conv(b["bridge"].get("conv"))
            mode = b["bridge"].get("mode") or "off"
            if not c or not can_view(c, me):
                raise ApiError("Conversation not found.")
            ok = ["off"] + ["ch%d" % i for i in range(40)]
            if c["type"] == "group":
                ok.append("radios")
            if c["type"] == "dm":
                ok = ["auto", "off"]
            if mode not in ok:
                raise ApiError("That choice doesn't fit this chat.")
            if mode.startswith("ch"):
                for k, v in list(m["bridge"].items()):
                    if v == mode and k != c["id"]:
                        m["bridge"][k] = "off"   # one chat per channel
            if mode == "auto":
                m["bridge"].pop(c["id"], None)
            else:
                m["bridge"][c["id"]] = mode
        if "match" in b:
            nid = (b["match"].get("node") or "").strip()
            if not re.fullmatch(r"mc-[0-9a-f]{12}|mcn-[0-9a-f]{10}", nid):
                raise ApiError("Radio not found.")
            mesh_match(nid, b["match"].get("pid") or "")
        bridge_found["t"] = 0                           # look again for what the bridge found
        if "positions" in b:                            # 1.3.0
            pb = b["positions"] or {}
            pos = m.setdefault("positions", {"ask": False, "every_min": 15, "sensors": False})
            if "every_min" in pb:
                em = int(pb.get("every_min") or 15)
                if not 5 <= em <= 240:
                    raise ApiError("Ask every 5 to 240 minutes.")
                pos["every_min"] = em
            if "sensors" in pb:
                pos["sensors"] = bool(pb["sensors"])
            if "ask" in pb:
                on = bool(pb["ask"])
                if on and not pos.get("ask"):
                    m["ask_noted"] = []                 # everyone gets the one-time note again
                    log("MeshCore: asking linked radios for their position every %d min (turned on by %s)" % (pos["every_min"], me["name"]))
                pos["ask"] = on
            mc_wake.set()
        if "ask_person" in b:                           # an Admin changes a person's choice (for children)
            ap = b["ask_person"] or {}
            tp = person(ap.get("pid"))
            if not tp or tp.get("deleted"):
                raise ApiError("Person not found.")
            lst = m.setdefault("no_ask", [])
            if ap.get("ask") and tp["id"] in lst:
                lst.remove(tp["id"])
            if not ap.get("ask") and tp["id"] not in lst:
                lst.append(tp["id"])
        if b.get("locate"):
            nid = str(b["locate"])
            if not re.fullmatch(r"mc-[0-9a-f]{12}", nid):
                raise ApiError("Radio not found.")
            err = mc_ask_queue(nid)
            if err:
                raise ApiError(err)
            return {"ok": True, "text": "📍 Asking that radio now. The answer usually takes 5 to 30 seconds."}
        if b.get("advert"):
            if not mc_rt["connected"]:
                raise ApiError("The MeshCore base radio isn't connected.")
            mc_cmd(bytes([7, 1]))                  # the base radio sends its own advert (flood)
        changed()
        if reconnect:
            mc_rt["gen"] += 1
            mc_rt["error"] = ""
            mc_wake.set()
        return {"ok": True}

    def POST_admin_mesh_test(self, q):
        self.admin(q)
        b = self.body_json()
        net = "mc" if b.get("net") == "mc" else "mt"
        m = net_cfg(net)
        host = (b.get("host") or m["host"] or "auto").strip()
        if host.lower() == "auto":
            host = mesh_host("auto")
        port = int(b.get("port") or m["port"] or (4404 if net == "mc" else 4403))
        rt = mc_rt if net == "mc" else mesh_rt
        if rt["connected"] and rt.get("sock") and rt["addr"] == "%s:%d" % (host, port):
            # 1.2.2: don't open a second connection (the bridge allows one program per radio)
            return {"ok": True, "text": "✅ Connected to the radio at %s for %s. (Test doesn't open a second connection: "
                    "a radio talks to one program at a time.)" % (rt["addr"], mesh_ago(now() - rt["since"]))}
        t0 = now()
        try:
            s = socket.create_connection((host, port), timeout=4)
            s.settimeout(0.6)
            try:
                hello = s.recv(300)
            except (socket.timeout, OSError):
                hello = b""
            s.close()
            busy = bridge_notice(hello)
            if busy is not None:
                return {"ok": False, "text": "⚠️ The bridge at %s:%d answered, but: %s" % (host, port, busy)}
            return {"ok": True, "text": "✅ Something answered at %s:%d in %d ms. %s" % (
                host, port, (now() - t0) * 1000,
                "Connected to the radio." if (mc_rt if net == "mc" else mesh_rt)["connected"] else
                "Tick Use this radio and Save; the radio connects within a few seconds.")}
        except Exception as e:
            why = ("nothing is listening there (start %s, see the directions)" % ("the MeshCore nomad-mesh-bridge" if net == "mc" else "nomad-mesh-bridge")) if isinstance(e, ConnectionRefusedError) else (str(e) or e.__class__.__name__)
            return {"ok": False, "text": "❌ %s:%d — %s" % (host, port, why)}

    def GET_mesh_positions(self, q):
        """1.1.2: radio positions for Nomad Navigator. Needs the shared key in the X-Nomad-Key header."""
        sh = mesh_cfg().get("share") or {}
        key = self.headers.get("X-Nomad-Key") or ""
        if not sh.get("enabled") or not sh.get("key"):
            raise ApiError("Sharing radio positions is turned off in Nomad Messages (⚙ › 📡 Radios).", 403)
        if not hmac.compare_digest(key.encode(), sh["key"].encode()):
            raise ApiError("Wrong key.", 403)
        mesh_rt["share_last"] = int(now())
        return {"ok": True, "connected": mesh_rt["connected"] or mc_rt["connected"], "positions": mesh_positions_list()}

    def GET_me_radio(self, q):
        me = self.me(q)
        m = mesh_cfg()
        rs = []
        for nid in mesh_radios_of(me["id"]):
            if net_of(nid) == "mc":
                n = mc_rt["contacts"].get(nid) or {}
                rs.append({"id": nid, "net": "mc", "long": n.get("name", ""), "short": "",
                           "heard": max(n.get("heard") or 0, state.get("radio_seen", {}).get(nid, 0)),
                           "contact": nid in mc_rt["contacts"], "ask": mc_ask_info(nid)})
            else:
                n = mesh_rt["nodes"].get(node_num(nid)) or {}
                rs.append({"id": nid, "net": "mt", "long": n.get("long", ""), "short": n.get("short", ""), "heard": n.get("heard", 0)})
        mcm = mc_cfg()
        pos = mcm.get("positions") or {}
        has_mc = any(r["net"] == "mc" and r["id"].startswith("mc-") for r in rs)
        return {"radios": rs, "send": me["id"] not in m.get("no_radio_send", []), "status": mesh_public(),
                "mcore": mc_public(), "base_id": node_id(mesh_rt["my_num"]) if mesh_rt["my_num"] else "",
                "mc_base_id": mc_rt.get("self_id", ""), "mc_base": mc_rt.get("name", ""),
                "ask": {"on": bool(pos.get("ask") and mcm.get("enabled")), "every_min": int(pos.get("every_min") or 15),
                        "me": me["id"] not in mcm.get("no_ask", []), "simple": bool(me.get("simple")),
                        "note": bool(pos.get("ask") and mcm.get("enabled") and has_mc and me["id"] not in mcm.get("ask_noted", []))}}

    def POST_me_radio(self, q):
        me = self.me(q, True)
        b = self.body_json()
        m = mesh_cfg()
        if b.get("code"):
            if not m.get("enabled") and not mc_cfg().get("enabled"):
                raise ApiError("The radios are off. An Admin turns them on in ⚙ › 📡 Radios.")
            for k in [k for k, v in mesh_claims.items() if v["pid"] == me["id"] or v["exp"] < now()]:
                mesh_claims.pop(k, None)
            code = None
            while not code or code in mesh_claims:
                code = "%04d" % random.randint(1000, 9999)
            mesh_claims[code] = {"pid": me["id"], "exp": now() + 900}
            return {"ok": True, "code": code, "base": mesh_node_name(mesh_rt["my_num"]) if mesh_rt["my_num"] else "",
                    "mc_base": mc_rt.get("name", ""), "mt_on": bool(m.get("enabled")), "mc_on": bool(mc_cfg().get("enabled"))}
        if "send" in b:
            lst = m.setdefault("no_radio_send", [])
            if b["send"] and me["id"] in lst:
                lst.remove(me["id"])
            if not b["send"] and me["id"] not in lst:
                lst.append(me["id"])
        if "ask" in b:                                  # 1.3.0: may my MeshCore radio be asked for its position?
            if me.get("simple"):
                raise ApiError("An Admin changes this for you.", 403)
            lst = mc_cfg().setdefault("no_ask", [])
            if b["ask"] and me["id"] in lst:
                lst.remove(me["id"])
            if not b["ask"] and me["id"] not in lst:
                lst.append(me["id"])
        if b.get("ask_note_seen"):
            lst = mc_cfg().setdefault("ask_noted", [])
            if me["id"] not in lst:
                lst.append(me["id"])
        if b.get("check"):                              # Check my radio
            nid = str(b["check"])
            if mc_radio_owner(nid) != me["id"]:
                raise ApiError("That isn't your radio.")
            err = mc_ask_queue(nid)
            if err:
                raise ApiError(err)
            return {"ok": True, "text": "📍 Asking your radio now. The answer usually takes 5 to 30 seconds."}
        if b.get("unlink"):
            rm = radio_map(b["unlink"])
            if rm.get(b["unlink"]) == me["id"]:
                rm.pop(b["unlink"], None)
        changed()
        return {"ok": True}

    def POST_msg_mesh_retry(self, q):
        me = self.me(q, True)
        cid, msg = find_msg(self.body_json().get("id"))
        c = conv(cid)
        if not msg or not c or not is_member(c, me["id"]):
            raise ApiError("Message not found.")
        if msg["from"] != me["id"] and not is_admin(me):
            raise ApiError("Only the sender or an Admin can send it again.", 403)
        net = "mc" if self.body_json().get("net") == "mc" else "mt"
        sender = person(msg["from"]) or me
        if net == "mc":
            state["mc_out"] = [x for x in state.get("mc_out", []) if x["mid"] != msg["id"]]
            msg.pop("mcore", None)
            mc_outgoing(c, sender, msg)
        else:
            state["mesh_out"] = [x for x in state.get("mesh_out", []) if x["mid"] != msg["id"]]
            msg.pop("mesh", None)
            mt_outgoing(c, sender, msg)
        msg["mrev"] = state["rev"] + 1
        changed()
        return {"ok": True}


# ---------------------------------------------------------------- HTTP
class ApiError(Exception):
    def __init__(self, msg, code=400):
        super().__init__(msg)
        self.code = code


MIME = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
        ".ico": "image/x-icon", ".json": "application/json"}


class Handler(MeshApi, BaseHTTPRequestHandler):
    server_version = "NomadMessages/" + APP_VERSION
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *a):
        pass

    # -- helpers
    def send(self, code, body, ctype="application/json", headers=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
            ctype = "application/json; charset=utf-8"
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Expose-Headers", "Content-Disposition")
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def body_bytes(self):
        if getattr(self, "_body", None) is not None:
            return self._body
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            self.close_connection = True
            raise ApiError("That is too big to send.", 413)
        self._body = self.rfile.read(n) if n else b""
        return self._body

    def body_json(self):
        b = self.body_bytes()
        try:
            return json.loads(b.decode("utf-8")) if b else {}
        except Exception:
            raise ApiError("Bad request.")

    def token(self, q):
        return self.headers.get("X-Token") or (q.get("t") or [""])[0]

    def me(self, q, activity=False):
        tok = self.token(q)
        s = sessions.get(tok)
        if not s:
            raise ApiError("signed-out", 401)
        p = person(s["pid"])
        if not p or p.get("deleted"):
            sessions.pop(tok, None)
            raise ApiError("signed-out", 401)
        mins = state["settings"].get("auto_signout", 0)
        if mins and now() - s.get("last", 0) > mins * 60 and not is_simple(p):
            sessions.pop(tok, None)
            save_sessions()
            raise ApiError("signed-out", 401)
        if activity:
            s["last"] = now()
            touch(p)
            d = state["devices"].get(s.get("dev") or "")
            if d and d.get("pid") == p["id"]:
                d["last_seen"] = now()
        return p

    def admin(self, q):
        p = self.me(q, True)
        if not is_admin(p):
            raise ApiError("Only an Admin can do that.", 403)
        return p

    # -- dispatch
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        self.route("GET")

    def do_POST(self):
        self.route("POST")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Token")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def route(self, method):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        path = u.path
        self._body = None
        try:
            if method == "POST":
                self.body_bytes()
            if path.startswith("/api/"):
                name = (method + "_" + path[5:].replace("/", "_").replace("-", "_"))
                fn = getattr(self, name, None)
                if not fn:
                    raise ApiError("Not found.", 404)
                if name == "GET_poll":
                    return fn(q)
                with lock:
                    res = fn(q)
                if res is not None:
                    self.send(200, res)
                return
            if path.startswith("/pic/"):
                return self.serve_pic(path, q)
            if path.startswith("/snd/"):
                return self.serve_sound(path, q)
            if path in ("/android", "/android/"):
                if not apk_info():   # a web-only install: there's no Android app to offer
                    return self.send(404, "<!doctype html><title>Nomad Messages</title><p>Not found.</p>", "text/html; charset=utf-8")
                with lock:
                    page = android_page()
                return self.send(200, page, "text/html; charset=utf-8")
            if path.startswith("/android/"):
                return self.serve_android(path[9:])
            return self.serve_static(path)
        except ApiError as e:
            self.send(e.code, {"error": str(e)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            log("error on", method, path, repr(e))
            try:
                self.send(500, {"error": "Something went wrong on nomad1: %s" % e})
            except Exception:
                pass

    def serve_static(self, path):
        if path in ("/", ""):
            path = "/index.html"
        fp = os.path.normpath(os.path.join(PUBLIC, path.lstrip("/")))
        if not fp.startswith(PUBLIC) or not os.path.isfile(fp):
            fp = os.path.join(PUBLIC, "index.html")
        with open(fp, "rb") as f:
            data = f.read()
        ext = os.path.splitext(fp)[1]
        self.send(200, data, MIME.get(ext, "application/octet-stream"))

    def serve_android(self, name):
        if name != "CHANGELOG.md" and not APK_RE.fullmatch(name):
            raise ApiError("Not found.", 404)
        fp = file_in(ANDROID, name)
        if not fp:
            raise ApiError("Not found.", 404)
        name = os.path.basename(fp)
        size = os.path.getsize(fp)
        self.send_response(200)
        self.send_header("Content-Type", "application/vnd.android.package-archive" if name.endswith(".apk")
                         else "text/markdown; charset=utf-8")
        self.send_header("Content-Length", str(size))
        if name.endswith(".apk"):
            self.send_header("Content-Disposition", 'attachment; filename="%s"' % name)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            with open(fp, "rb") as f:
                shutil.copyfileobj(f, self.wfile)

    def serve_pic(self, path, q):
        m = re.fullmatch(r"/pic/([0-9a-f]+)(_t)?\.jpg", path)
        if not m:
            raise ApiError("Not found.", 404)
        with lock:
            pid = next((k for k in pic_index if k == m.group(1)), None)   # nomad1's own id
            cid = pic_index.get(pid) if pid else None
            if cid is None:
                raise ApiError("Picture not found.", 404)
            if cid != "":
                me = self.me(q)
                c = conv(cid)
                if not c or not can_view(c, me):
                    raise ApiError("Not allowed.", 403)
        fp = os.path.join(PICS, pid + ("_t" if m.group(2) else "") + ".jpg")
        if not os.path.exists(fp):
            raise ApiError("Picture not found.", 404)
        with open(fp, "rb") as f:
            data = f.read()
        hdr = {"Cache-Control": "private, max-age=86400"}
        if (q.get("dl") or [""])[0]:
            hdr["Content-Disposition"] = 'attachment; filename="picture-%s.jpg"' % pid
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Expose-Headers", "Content-Disposition")
        for k, v in hdr.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    # ============================================================ public
    def GET_public(self, q):
        s = state["settings"]
        out = {"version": APP_VERSION, "setup": len(state["people"]) == 0,
               "people": [public_person(p) for p in active_people() if not p.get("radio_only")],
               "pins_off_all": s["pins_off_all"], "keep_admin_pin": s["keep_admin_pin"],
               "new_device_pin": bool(s.get("new_device_pin")), "admin_read_all": admin_read_all()}
        d = state["devices"].get((q.get("dev") or [""])[0])
        dp = person(d.get("pid")) if d else None
        if dp and dp.get("deleted"):
            dp = None
        out["device"] = {"known": bool(d), "pid": dp["id"] if dp else None, "locked": is_simple(dp)}
        return out

    def device_gate(self, b, p):
        """Who may sign in on this device: a child's device stays theirs, and (if the Admin chose) a new
        device needs an Admin's PIN. Returns None if allowed, or the reply asking for an Admin's PIN."""
        s = state["settings"]
        devid = (b.get("dev") or "")[:80]
        d = state["devices"].get(devid) if devid else None
        dp = person(d.get("pid")) if d else None
        why = None
        if dp and is_simple(dp) and dp["id"] != p["id"]:
            why = "locked"
        elif s.get("new_device_pin") and not (d and dp and not dp.get("deleted")):
            if not devid:
                raise ApiError("Update N-Messages to sign in on this phone (N-Messages 1.0.2 or newer).")
            why = "new"
        if not why:
            return None
        if is_admin(p) and pin_required(p) and p.get("pin_hash"):
            return None           # an Admin signing in with their own PIN
        if not any(a.get("pin_hash") for a in admins()):
            raise ApiError("This device needs an Admin's PIN, but no Admin has a PIN. "
                           "An Admin can change it in ⚙ › People › Devices on another device.", 403)
        ap = b.get("admin_pin")
        if ap is None:
            return {"need_admin_pin": True, "why": why, "owner": dp["name"] if (dp and why == "locked") else None}
        f = fails.get("_admin", [0, 0])
        if f[1] > now():
            raise ApiError("Too many wrong PINs. Try again in %d seconds." % int(f[1] - now() + 1), 429)
        if not admin_pin_ok(ap):
            f[0] += 1
            if f[0] >= 5:
                f = [0, now() + 60]
            fails["_admin"] = f
            raise ApiError("That's not an Admin's PIN.", 403)
        fails.pop("_admin", None)
        return None

    def note_device(self, b, p, tok):
        devid = (b.get("dev") or "")[:80]
        if not devid:
            return
        d = state["devices"].setdefault(devid, {"id": devid, "created": now()})
        d.update({"pid": p["id"], "name": (b.get("dev_name") or d.get("name") or "Device")[:60],
                  "kind": "app" if b.get("dev_kind") == "app" else "browser", "last_seen": now()})
        sessions[tok]["dev"] = devid
        changed()

    def POST_setup(self, q):
        if state["people"]:
            raise ApiError("Nomad Messages is already set up.")
        b = self.body_json()
        name = (b.get("name") or "").strip()[:40]
        pin = b.get("pin") or ""
        if not name:
            raise ApiError("Type your name.")
        if not valid_pin(pin):
            raise ApiError("The PIN must be 4 to 8 digits.")
        salt, h = hash_pin(pin)
        p = {"id": new_id(), "name": name, "color": b.get("color") or COLORS[0], "role": "admin",
             "pin_salt": salt, "pin_hash": h, "no_pin": False, "created": now(), "last_used": now()}
        state["people"].append(p)
        state["settings"]["tz_offset_min"] = int(b.get("tz") or 0)
        ensure_everyone()
        changed()
        return self.start_session(p, b)

    def start_session(self, p, b=None):
        tok = secrets.token_urlsafe(24)
        sessions[tok] = {"pid": p["id"], "last": now(), "created": now()}
        touch(p)
        if b:
            self.note_device(b, p, tok)
        save_sessions()
        return {"ok": True, "token": tok, "must_change": bool(p.get("must_change"))}

    def POST_login(self, q):
        b = self.body_json()
        p = person(b.get("pid"))
        if not p or p.get("deleted"):
            raise ApiError("That person was not found.")
        if p.get("radio_only"):
            raise ApiError("%s is a radio, not someone who signs in here." % p["name"])
        gate = self.device_gate(b, p)
        if gate:
            return gate
        f = fails.get(p["id"], [0, 0])
        if f[1] > now():
            raise ApiError("Too many wrong PINs. Try again in %d seconds." % int(f[1] - now() + 1), 429)
        if is_admin(p) and b.get("tz") is not None:
            state["settings"]["tz_offset_min"] = int(b.get("tz") or 0)
        if not pin_required(p):
            return self.start_session(p, b)
        if not p.get("pin_hash"):
            newpin = b.get("new_pin")
            if not newpin:
                return {"need_new_pin": True}
            if not valid_pin(newpin):
                raise ApiError("The PIN must be 4 to 8 digits.")
            p["pin_salt"], p["pin_hash"] = hash_pin(newpin)
            p.pop("must_change", None)
            changed()
            return self.start_session(p, b)
        pin = b.get("pin")
        if pin is None:
            return {"need_pin": True}
        if not check_pin(p, str(pin)):
            f[0] += 1
            if f[0] >= 5:
                f = [0, now() + 60]
                fails[p["id"]] = f
                raise ApiError("Wrong PIN 5 times. %s is locked for 1 minute." % p["name"], 429)
            fails[p["id"]] = f
            raise ApiError("Wrong PIN. %d tr%s left." % (5 - f[0], "y" if 5 - f[0] == 1 else "ies"), 403)
        fails.pop(p["id"], None)
        return self.start_session(p, b)

    def POST_logout(self, q):
        ss = sessions.get(self.token(q))
        if ss and is_simple(person(ss.get("pid"))):
            raise ApiError("Ask a parent: an Admin can change who uses this device in ⚙ › People › Devices.", 403)
        sessions.pop(self.token(q), None)
        save_sessions()
        return {"ok": True}

    def POST_ping(self, q):
        self.me(q, True)
        return {"ok": True}

    # ============================================================ live
    def GET_poll(self, q):
        rev = int((q.get("rev") or ["0"])[0])
        tk = int((q.get("tick") or ["0"])[0])
        notick = (q.get("notick") or [""])[0] == "1"
        wait = min(90, max(5, int((q.get("wait") or ["25"])[0])))
        with lock:
            self.me(q)
            end = now() + wait
            while state["rev"] == rev and (notick or tick == tk):
                left = end - now()
                if left <= 0:
                    break
                cond.wait(left)
            res = {"rev": state["rev"], "tick": tick}
        self.send(200, res)

    def GET_state(self, q):
        me = self.me(q)
        return state_view(me)

    def GET_messages(self, q):
        me = self.me(q)
        c = conv((q.get("conv") or [""])[0])
        if not c or not can_view(c, me):
            raise ApiError("That conversation was not found.", 404)
        msgs = state["messages"].get(c["id"], [])
        since = q.get("since")
        before = q.get("before")
        from_id = q.get("from_id")
        more = False
        if since is not None:
            r = int(since[0])
            out = [m for m in msgs if m.get("mrev", 0) > r]
        elif from_id:
            idx = next((i for i, m in enumerate(msgs) if m["id"] == from_id[0]), None)
            start = max(0, (idx if idx is not None else len(msgs)) - 30)
            out = msgs[start:]
            more = start > 0
        elif before:
            idx = next((i for i, m in enumerate(msgs) if m["id"] == before[0]), len(msgs))
            start = max(0, idx - 150)
            out = msgs[start:idx]
            more = start > 0
        else:
            start = max(0, len(msgs) - 150)
            out = msgs[start:]
            more = start > 0
        return {"rev": state["rev"], "conv": c["id"], "messages": [msg_view(m) for m in out], "more": more,
                "reads": state["reads"].get(c["id"], {}), "purge_rev": c.get("purge_rev", 0)}

    def POST_read(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c = conv(b.get("conv"))
        if not c or not is_member(c, me["id"]):
            return {"ok": False}
        ts = float(b.get("ts") or 0)
        r = state["reads"].setdefault(c["id"], {})
        if ts > r.get(me["id"], 0):
            r[me["id"]] = ts
            changed()
        return {"ok": True}

    def POST_typing(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c = conv(b.get("conv"))
        if c and is_member(c, me["id"]):
            typing.setdefault(c["id"], {})[me["id"]] = now() if not b.get("stop") else 0
            bump_tick()
        return {"ok": True}

    # ============================================================ profile
    def POST_me(self, q):
        me = self.me(q, True)
        b = self.body_json()
        if "name" in b:
            n = (b["name"] or "").strip()[:40]
            if not n:
                raise ApiError("Type a name.")
            if any(p["name"].lower() == n.lower() and p["id"] != me["id"] for p in active_people()):
                raise ApiError("Someone already has that name.")
            me["name"] = n
        if "color" in b:
            me["color"] = b["color"]
        if b.get("avatar"):
            pic = store_pic(b["avatar"], None)
            if me.get("avatar"):
                delete_pic_files(me["avatar"])
            me["avatar"] = pic["id"]
            pic_index[pic["id"]] = ""
        if b.get("remove_avatar") and me.get("avatar"):
            delete_pic_files(me["avatar"])
            me["avatar"] = None
        changed()
        return {"ok": True}

    def POST_me_pin(self, q):
        me = self.me(q, True)
        b = self.body_json()
        if me.get("pin_hash") and not check_pin(me, str(b.get("current") or "")):
            raise ApiError("Your current PIN is not right.", 403)
        if not valid_pin(b.get("new") or ""):
            raise ApiError("The new PIN must be 4 to 8 digits.")
        me["pin_salt"], me["pin_hash"] = hash_pin(b["new"])
        me.pop("must_change", None)
        changed()
        return {"ok": True}

    def POST_me_nopin(self, q):
        me = self.me(q, True)
        b = self.body_json()
        if b.get("value"):
            if me.get("pin_hash") and not check_pin(me, str(b.get("current") or "")):
                raise ApiError("Your current PIN is not right.", 403)
            me["no_pin"] = True
        else:
            if not valid_pin(b.get("new") or ""):
                raise ApiError("Choose a new PIN of 4 to 8 digits.")
            me["pin_salt"], me["pin_hash"] = hash_pin(b["new"])
            me["no_pin"] = False
            me.pop("must_change", None)
        changed()
        return {"ok": True}

    # ============================================================ admin: people & settings
    def POST_admin_person(self, q):
        me = self.admin(q)
        b = self.body_json()
        name = (b.get("name") or "").strip()[:40]
        if not name:
            raise ApiError("Type a name.")
        pid = b.get("id")
        if any(p["name"].lower() == name.lower() and p["id"] != pid for p in active_people()):
            raise ApiError("Someone already has that name.")
        if pid:
            p = person(pid)
            if not p or p.get("deleted"):
                raise ApiError("Person not found.")
        else:
            used = {p["color"] for p in active_people()}
            p = {"id": new_id(), "name": name, "color": next((c for c in COLORS if c not in used), COLORS[0]),
                 "role": "member", "pin_salt": None, "pin_hash": None, "no_pin": False, "created": now(),
                 "last_used": now()}
            state["people"].append(p)
        p["name"] = name
        if b.get("color"):
            p["color"] = b["color"]
        role = b.get("role") or p.get("role", "member")
        if role != "admin" and p.get("role") == "admin" and len(admins()) <= 1:
            raise ApiError("There must always be at least one Admin.")
        p["role"] = "admin" if role == "admin" else "member"
        if "no_pin" in b:
            p["no_pin"] = bool(b["no_pin"])
        if "simple" in b:
            p["simple"] = bool(b["simple"]) and p["role"] != "admin"
        if p["role"] == "admin":
            p["simple"] = False
        if b.get("pin"):
            if not valid_pin(b["pin"]):
                raise ApiError("The PIN must be 4 to 8 digits.")
            p["pin_salt"], p["pin_hash"] = hash_pin(b["pin"])
            p["must_change"] = True
            fails.pop(p["id"], None)
        changed()
        return {"ok": True, "id": p["id"]}

    def POST_admin_person_delete(self, q):
        me = self.admin(q)
        b = self.body_json()
        p = person(b.get("id"))
        if not p or p.get("deleted"):
            raise ApiError("Person not found.")
        if p.get("role") == "admin" and len(admins()) <= 1:
            raise ApiError("There must always be at least one Admin.")
        delete_person(p, bool(b.get("keep_messages", True)))
        changed()
        return {"ok": True}

    def POST_admin_person_keep(self, q):
        self.admin(q)
        p = person(self.body_json().get("id"))
        if not p or p.get("deleted"):
            raise ApiError("Person not found.")
        p["last_used"] = now()
        changed()
        return {"ok": True}

    def GET_admin_unused(self, q):
        self.admin(q)
        days = int((q.get("days") or ["0"])[0] or 0)
        lst = unused_report(days) if days else []
        return {"names": [p["name"] for p in lst]}

    def POST_admin_settings(self, q):
        me = self.admin(q)
        b = self.body_json()
        s = state["settings"]
        needs_pin = False
        if "pins_off_all" in b and bool(b["pins_off_all"]) and not s["pins_off_all"]:
            needs_pin = True
        if "keep_admin_pin" in b and not b["keep_admin_pin"] and s["keep_admin_pin"]:
            needs_pin = True
        if "admin_read_all" in b and bool(b["admin_read_all"]) != admin_read_all():
            needs_pin = True
        if needs_pin and me.get("pin_hash") and not check_pin(me, str(b.get("admin_pin") or "")):
            raise ApiError("Your Admin PIN is not right.", 403)
        if "admin_read_all" in b and bool(b["admin_read_all"]) != admin_read_all():
            s["admin_read_all"] = bool(b["admin_read_all"])
            log("Setting: Admins can read all conversations is now %s (by %s)" % ("ON" if s["admin_read_all"] else "OFF", me["name"]))
        if "pins_off_all" in b:
            s["pins_off_all"] = bool(b["pins_off_all"])
            if not s["pins_off_all"]:
                s["keep_admin_pin"] = True
        if "keep_admin_pin" in b and s["pins_off_all"]:
            s["keep_admin_pin"] = bool(b["keep_admin_pin"])
        if "auto_signout" in b:
            v = int(b["auto_signout"] or 0)
            s["auto_signout"] = v if v in (0, 15, 60, 240) else 0
        if "backups_keep" in b:
            s["backups_keep"] = min(50, max(1, int(b["backups_keep"] or 5)))
            prune_backups()
        if "tz" in b:
            s["tz_offset_min"] = int(b["tz"] or 0)
        if "unused_enabled" in b:
            s["unused_enabled"] = bool(b["unused_enabled"])
        if "unused_days" in b:
            d = int(b["unused_days"] or 365)
            if d < 30 or d > 3650:
                raise ApiError("Pick a number of days from 30 to 3650.")
            s["unused_days"] = d
        if "android_popup" in b:
            s["android_popup"] = bool(b["android_popup"])
        if "server_name" in b:
            s["server_name"] = (b["server_name"] or "").strip()[:60]
        if "kid_edit_min" in b:
            v = int(b["kid_edit_min"] if b["kid_edit_min"] not in (None, "") else -1)
            if v < 0 or v > 10080:
                raise ApiError("Type a number of minutes from 0 to 10080 (one week).")
            s["kid_edit_min"] = v
        if "kid_emoji_on" in b:
            s["kid_emoji_on"] = bool(b["kid_emoji_on"])
        if "kid_emoji_max" in b:
            v = int(b["kid_emoji_max"] if b["kid_emoji_max"] not in (None, "") else -1)
            if v < 0 or v > 1000:
                raise ApiError("Type a number of emojis from 0 to 1000.")
            s["kid_emoji_max"] = v
        if "kid_emoji_min" in b:
            v = int(b["kid_emoji_min"] or 0)
            if v < 1 or v > 1440:
                raise ApiError("Type a number of minutes from 1 to 1440 (one day).")
            s["kid_emoji_min"] = v
        if "new_device_pin" in b:
            s["new_device_pin"] = bool(b["new_device_pin"])
        changed()
        return {"ok": True}

    def GET_admin_devices(self, q):
        self.admin(q)
        out = []
        for d in sorted(state["devices"].values(), key=lambda x: -x.get("last_seen", 0)):
            p = person(d.get("pid"))
            out.append({"id": d["id"], "name": d.get("name") or "Device", "kind": d.get("kind", "browser"),
                        "pid": p["id"] if p and not p.get("deleted") else None, "last_seen": d.get("last_seen", 0),
                        "signed_in": any(v.get("dev") == d["id"] for v in sessions.values())})
        return {"devices": out}

    def POST_admin_device(self, q):
        self.admin(q)
        b = self.body_json()
        d = state["devices"].get(b.get("id"))
        if not d:
            raise ApiError("That device was not found.")
        if b.get("remove"):
            del state["devices"][d["id"]]
        else:
            pid = b.get("pid") or None
            if pid and (not person(pid) or person(pid).get("deleted")):
                raise ApiError("Person not found.")
            d["pid"] = pid
        # whoever was signed in there has to sign in again (as the new person)
        for k in [k for k, v in sessions.items() if v.get("dev") == d["id"]]:
            del sessions[k]
        save_sessions()
        changed()
        return {"ok": True}

    # ============================================================ admin: cleanup
    def GET_admin_cleanup(self, q):
        self.admin(q)
        md = int((q.get("msgs") or ["0"])[0])
        pd = int((q.get("pics") or ["0"])[0])
        kp = (q.get("keep_pinned") or ["0"])[0] == "1"
        nm, npics = cleanup_preview(md, pd, kp)
        msg_bytes = os.path.getsize(STATE_FILE) if os.path.exists(STATE_FILE) else 0
        return {"messages": nm, "pictures": npics, "msg_bytes": msg_bytes, "pic_bytes": folder_size(PICS),
                "settings": {k: state["settings"][k] for k in ("cleanup_msgs_days", "cleanup_pics_days",
                                                                 "cleanup_keep_pinned")}}

    def POST_admin_cleanup(self, q):
        self.admin(q)
        b = self.body_json()
        allowed = (0, 30, 90, 182, 365, 730)
        md = int(b.get("msgs") or 0)
        pd = int(b.get("pics") or 0)
        if md not in allowed or pd not in allowed:
            raise ApiError("Pick one of the choices.")
        lock.release()
        try:
            name = make_backup("before-cleanup")
        finally:
            lock.acquire()
        s = state["settings"]
        s["cleanup_msgs_days"], s["cleanup_pics_days"] = md, pd
        s["cleanup_keep_pinned"] = bool(b.get("keep_pinned"))
        nm, npics = run_cleanup()
        changed()
        return {"ok": True, "messages": nm, "pictures": npics, "backup": name}

    # ============================================================ admin: backups
    def GET_admin_backups(self, q):
        self.admin(q)
        lst = list_backups()
        for b in lst:
            b["reason_text"] = REASONS.get(b["reason"], b["reason"] or "Backup")
        return {"backups": lst, "keep": state["settings"]["backups_keep"], "total": folder_size(BACKUPS)}

    def GET_admin_backup_info(self, q):
        self.admin(q)
        c = counts(state)
        npeople = len(active_people())
        size = folder_size(PICS) + (os.path.getsize(STATE_FILE) if os.path.exists(STATE_FILE) else 0)
        lst = sorted([f for f in os.listdir(BACKUPS) if f.endswith(".zip")],
                     key=lambda f: os.path.getmtime(os.path.join(BACKUPS, f)))
        keep = state["settings"]["backups_keep"]
        oldest = lst[0] if len(lst) >= keep else None
        return {"counts": c, "people": npeople, "size": size, "keep": keep, "have": len(lst),
                "will_delete": oldest, "filename": "nomad-messages-backup-%s.zip" % utc_stamp()[:10]}

    def POST_admin_backup_now(self, q):
        self.admin(q)
        lock.release()
        try:
            name = make_backup("manual")
        finally:
            lock.acquire()
        return {"ok": True, "name": name, "size": os.path.getsize(os.path.join(BACKUPS, name))}

    def GET_admin_backup_download(self, q):
        self.admin(q)
        fp = file_in(BACKUPS, (q.get("name") or [""])[0], ".zip")
        if not fp:
            raise ApiError("Backup not found.", 404)
        lock.release()
        try:
            self.send_file(fp, os.path.basename(fp))
        finally:
            lock.acquire()

    def GET_admin_export_full(self, q):
        self.admin(q)
        lock.release()
        tmp = os.path.join(DATA_ROOT, ".export-%s.zip" % secrets.token_hex(6))
        try:
            make_backup("export", export_path=tmp)
            self.send_file(tmp, "nomad-messages-backup-%s.zip" % utc_stamp()[:10])
        finally:
            try:
                os.remove(tmp)
            except OSError:
                pass
            lock.acquire()

    def send_file(self, path, dlname):
        size = os.path.getsize(path)
        self.send_response(200)
        self.send_header("Content-Type", "application/zip")
        self.send_header("Content-Length", str(size))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Expose-Headers", "Content-Disposition")
        self.send_header("Content-Disposition", 'attachment; filename="%s"' % dlname)
        self.end_headers()
        with open(path, "rb") as f:
            shutil.copyfileobj(f, self.wfile)

    def POST_admin_restore_inspect(self, q):
        """Body: a zip upload, or JSON {name} for a backup on nomad1."""
        self.admin(q)
        ctype = self.headers.get("Content-Type", "")
        if ctype.startswith("application/json"):
            path = file_in(BACKUPS, self.body_json().get("name", ""), ".zip")
            if not path:
                raise ApiError("Backup not found.")
            src = os.path.basename(path)
        else:
            data = self.body_bytes()
            path = os.path.join(BACKUPS, ".upload-%s.zip" % secrets.token_hex(6))
            with open(path, "wb") as f:
                f.write(data)
            src = None
        try:
            s, info = read_backup_zip(path)
        except (zipfile.BadZipFile, json.JSONDecodeError, UnicodeDecodeError):
            if not src:
                os.remove(path)
            raise ApiError("That file is not a zip backup.")
        except ValueError as e:
            if not src:
                os.remove(path)
            raise ApiError(str(e))
        tok = secrets.token_hex(12)
        pending_restores[tok] = {"path": path, "name": src, "created": now()}
        c = counts(s)
        created = info.get("created") or (s["meta"].get("created"))
        return {"token": tok, "counts": c, "created": created, "version": info.get("version", "?")}

    def POST_admin_restore(self, q):
        self.admin(q)
        b = self.body_json()
        pr = pending_restores.pop(b.get("token", ""), None)
        if not pr:
            raise ApiError("Please choose the backup again.")
        lock.release()
        try:
            safety, info = do_restore(pr["path"], pr["name"])
        finally:
            lock.acquire()
            if not pr["name"]:
                try:
                    os.remove(pr["path"])
                except OSError:
                    pass
        return {"ok": True, "safety": safety}

    # ============================================================ conversations
    def POST_conv_new(self, q):
        me = self.me(q, True)
        b = self.body_json()
        if b.get("type") == "dm":
            other = person(b.get("with"))
            if not other or other.get("deleted") or other["id"] == me["id"]:
                raise ApiError("Pick someone to message.")
            for c in state["conversations"]:
                if c["type"] == "dm" and set(c["members"]) == {me["id"], other["id"]}:
                    return {"ok": True, "id": c["id"]}
            c = {"id": new_id(), "type": "dm", "name": "", "emoji": "", "members": [me["id"], other["id"]],
                 "created_by": me["id"], "created": now(), "purge_rev": 0}
        else:
            name = (b.get("name") or "").strip()[:60]
            if not name:
                raise ApiError("Give the group a name.")
            mem = [x for x in (b.get("members") or []) if person(x) and not person(x).get("deleted")]
            if me["id"] not in mem:
                mem.insert(0, me["id"])
            if len(mem) < 2:
                raise ApiError("Pick at least one other person.")
            c = {"id": new_id(), "type": "group", "name": name, "emoji": (b.get("emoji") or "💬")[:16],
                 "members": mem, "created_by": me["id"], "created": now(), "purge_rev": 0}
            if b.get("picture"):
                pic = store_pic(b["picture"], None)
                c["picture"] = pic["id"]
                pic_index[pic["id"]] = c["id"]
        state["conversations"].append(c)
        state["messages"][c["id"]] = []
        state["reads"][c["id"]] = {}
        changed()
        return {"ok": True, "id": c["id"]}

    def POST_conv_update(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c = conv(b.get("id"))
        if not c or c["type"] != "group":
            raise ApiError("Only group chats can be changed.")
        member = is_member(c, me["id"])
        boss = c.get("created_by") == me["id"] or is_admin(me)
        if not member and not admin_peek(me):
            raise ApiError("You're not in this group.", 403)
        if "name" in b:
            n = (b["name"] or "").strip()[:60]
            if not n:
                raise ApiError("Give the group a name.")
            c["name"] = n
        if "emoji" in b:
            c["emoji"] = (b["emoji"] or "💬")[:16]
        if b.get("picture"):
            pic = store_pic(b["picture"], None)
            if c.get("picture"):
                delete_pic_files(c["picture"])
            c["picture"] = pic["id"]
            pic_index[pic["id"]] = c["id"]
        if b.get("remove_picture") and c.get("picture"):
            delete_pic_files(c["picture"])
            c["picture"] = None
        for x in b.get("add") or []:
            p = person(x)
            if p and not p.get("deleted") and x not in c["members"]:
                c["members"].append(x)
        rem = b.get("remove") or []
        if rem and not boss:
            raise ApiError("Only the person who made the group or an Admin can remove people.", 403)
        for x in rem:
            if x in c["members"]:
                c["members"].remove(x)
        changed()
        return {"ok": True}

    def POST_conv_leave(self, q):
        me = self.me(q, True)
        c = conv(self.body_json().get("id"))
        if not c or c["type"] != "group" or me["id"] not in c["members"]:
            raise ApiError("You can only leave a group chat you're in.")
        c["members"].remove(me["id"])
        changed()
        return {"ok": True}

    def POST_conv_delete(self, q):
        me = self.me(q, True)
        c = conv(self.body_json().get("id"))
        if not c or c["type"] == "everyone" or not can_view(c, me):
            raise ApiError("This conversation can't be deleted.")
        if c["type"] == "group" and not (c.get("created_by") == me["id"] or is_admin(me)):
            raise ApiError("Only the person who made the group or an Admin can delete it.", 403)
        if c["type"] == "dm" and not is_admin(me):
            raise ApiError("Only an Admin can delete a direct message conversation.", 403)
        delete_conv(c["id"])
        changed()
        return {"ok": True}

    def POST_conv_pin(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c = conv(b.get("id"))
        if not c or not can_view(c, me):
            raise ApiError("Conversation not found.")
        lst = state["pinned"].setdefault(me["id"], [])
        if b.get("value") and c["id"] not in lst:
            lst.append(c["id"])
        if not b.get("value") and c["id"] in lst:
            lst.remove(c["id"])
        changed()
        return {"ok": True}

    # ============================================================ messages
    def POST_send(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c = conv(b.get("conv"))
        if not c or not is_member(c, me["id"]):
            raise ApiError("You're not in this conversation.", 403)
        if c["type"] == "dm":
            other = [person(x) for x in c["members"] if x != me["id"]]
            if not other or not other[0] or other[0].get("deleted"):
                raise ApiError("That person is no longer a member.")
        cidv = (b.get("cid") or "")[:64] or None
        if cidv:
            for m in state["messages"].get(c["id"], []):
                if m.get("cid") == cidv:
                    return {"ok": True, "id": m["id"], "ts": m["ts"], "duplicate": True}
        text = (b.get("text") or "")[:20000]
        pics_in = b.get("pics") or []
        if len(pics_in) > MAX_PICS:
            raise ApiError("Up to %d pictures per message." % MAX_PICS)
        if not text.strip() and not pics_in:
            raise ApiError("Type a message or add a picture.")
        stripped, el = 0, emoji_left(me)
        if el is not None:
            n = emoji_count(text)
            if n > el[0]:
                text, stripped = emoji_keep(text, el[0])
                if not text.strip() and not pics_in:
                    raise ApiError("No more emojis for %s." % wait_text(el[1]), 429)
            emoji_use(me, n - stripped)
        pics = []
        for p in pics_in:
            pics.append(store_pic(p.get("full"), p.get("thumb"), p.get("w"), p.get("h")))
        msg = {"id": new_id(), "from": me["id"], "ts": now(), "text": text, "pics": pics,
               "reply_to": b.get("reply_to"), "edited": False, "deleted": False, "reactions": {},
               "mrev": state["rev"] + 1, "cid": cidv}
        for p in pics:
            pic_index[p["id"]] = c["id"]
        state["messages"][c["id"]].append(msg)
        c["last_ts"] = msg["ts"]
        state["reads"].setdefault(c["id"], {})[me["id"]] = msg["ts"]
        typing.get(c["id"], {}).pop(me["id"], None)
        mesh_outgoing(c, me, msg)
        changed()
        out = {"ok": True, "id": msg["id"], "ts": msg["ts"]}
        if stripped:
            out.update({"stripped": stripped, "wait": el[1]})
        return out

    def _msg_for_change(self, me, mid):
        cid, m = find_msg(mid)
        if not m or not conv(cid) or not can_view(conv(cid), me):
            raise ApiError("That message was not found.")
        return conv(cid), m

    def POST_msg_edit(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c, m = self._msg_for_change(me, b.get("id"))
        if m["from"] != me["id"] or m.get("deleted"):
            raise ApiError("You can only edit your own messages.", 403)
        if not kid_edit_ok(me, m):
            mins = int(state["settings"].get("kid_edit_min") or 0)
            raise ApiError("Too late to edit (%d minutes)." % mins if mins else "Editing is turned off for you.", 403)
        t = (b.get("text") or "")[:20000]
        stripped, el = 0, emoji_left(me)
        if el is not None:
            old, new = emoji_count(m.get("text")), emoji_count(t)
            if new - old > el[0]:
                t, stripped = emoji_keep(t, old + el[0])
            emoji_use(me, max(0, new - stripped - old))
        if not t.strip() and not m.get("pics"):
            raise ApiError("A message can't be empty. Delete it instead.")
        m["text"] = t
        m["edited"] = True
        m["mrev"] = state["rev"] + 1
        changed()
        return {"ok": True, "stripped": stripped} if stripped else {"ok": True}

    def POST_msg_delete(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c, m = self._msg_for_change(me, b.get("id"))
        if m["from"] != me["id"] and not is_admin(me):
            raise ApiError("You can only delete your own messages.", 403)
        if is_simple(me):
            raise ApiError("Ask a parent to delete a message.", 403)
        if not can_view(c, me):
            raise ApiError("Not allowed.", 403)
        for p in m.get("pics", []):
            if not p.get("removed"):
                delete_pic_files(p["id"])
        m.update({"text": "", "pics": [], "deleted": True, "reactions": {}, "mrev": state["rev"] + 1,
                  "deleted_by": me["id"] if me["id"] != m["from"] else None})
        changed()
        return {"ok": True}

    def POST_msg_pic_delete(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c, m = self._msg_for_change(me, b.get("id"))
        if m["from"] != me["id"] and not is_admin(me):
            raise ApiError("Only the sender or an Admin can delete this picture.", 403)
        if is_simple(me):
            raise ApiError("Ask a parent to delete a picture.", 403)
        found = False
        for p in m.get("pics", []):
            if p["id"] == b.get("pic") and not p.get("removed"):
                delete_pic_files(p["id"])
                found = True
        m["pics"] = [p for p in m["pics"] if p["id"] != b.get("pic")]
        if not m["pics"] and not (m.get("text") or "").strip():
            m["deleted"] = True
        m["mrev"] = state["rev"] + 1
        if found:
            changed()
        return {"ok": True}

    def POST_msg_react(self, q):
        me = self.me(q, True)
        b = self.body_json()
        c, m = self._msg_for_change(me, b.get("id"))
        if not is_member(c, me["id"]):
            raise ApiError("Only people in this conversation can react.", 403)
        if m.get("deleted"):
            raise ApiError("That message was deleted.")
        e = (b.get("emoji") or "")[:16]
        if not e:
            raise ApiError("Pick an emoji.")
        r = m.setdefault("reactions", {})
        lst = r.setdefault(e, [])
        if me["id"] in lst:
            lst.remove(me["id"])
        else:
            el = emoji_left(me)
            if el is not None:
                if el[0] < 1:
                    if not lst:
                        del r[e]
                    raise ApiError("No more emojis for %s." % wait_text(el[1]), 429)
                emoji_use(me, 1)
            lst.append(me["id"])
        if not lst:
            del r[e]
        note_reaction(c, m, me, e, me["id"] in r.get(e, []))
        m["mrev"] = state["rev"] + 1
        changed()
        return {"ok": True}

    # ============================================================ search / pictures / export
    def GET_search(self, q):
        me = self.me(q)
        text = (q.get("q") or [""])[0].strip().lower()
        who = (q.get("from") or [""])[0]
        only = (q.get("conv") or [""])[0]
        allc = (q.get("all") or [""])[0] == "1" and admin_peek(me)
        if not text and not who:
            return {"results": []}
        res = []
        for c in state["conversations"]:
            if only and c["id"] != only:
                continue
            if not (is_member(c, me["id"]) or (allc and admin_peek(me)) or (only and admin_peek(me))):
                continue
            for m in reversed(state["messages"].get(c["id"], [])):
                if m.get("deleted"):
                    continue
                if who and m["from"] != who:
                    continue
                if text and text not in (m.get("text") or "").lower():
                    continue
                res.append({"conv": c["id"], "id": m["id"], "from": m["from"], "ts": m["ts"],
                            "text": (m.get("text") or "")[:300], "pics": len(m.get("pics", []))})
                if len(res) >= 200:
                    break
        res.sort(key=lambda r: -r["ts"])
        return {"results": res[:200]}

    def GET_pictures(self, q):
        me = self.me(q)
        c = conv((q.get("conv") or [""])[0])
        if not c or not can_view(c, me):
            raise ApiError("Conversation not found.", 404)
        out = []
        for m in state["messages"].get(c["id"], []):
            for p in m.get("pics", []):
                if not p.get("removed"):
                    out.append({"id": p["id"], "w": p.get("w"), "h": p.get("h"), "msg": m["id"],
                                "from": m["from"], "ts": m["ts"]})
        return {"pictures": out}

    # ============================================================ My sounds (custom tones)
    def POST_me_sound(self, q):
        me = self.me(q, True)
        b = self.body_json()
        lst = me.setdefault("sounds", [])
        if len(lst) >= MAX_SOUNDS:
            raise ApiError("You can keep up to %d sounds. Delete one first (⚙ › My profile › My sounds)." % MAX_SOUNDS)
        name = (b.get("name") or "").strip()[:40] or "My sound"
        m = re.match(r"data:([\w/.+-]+)?(;[\w=.-]+)*;base64,(.*)$", b.get("data") or "", re.S)
        if not m:
            raise ApiError("That isn't a sound file.")
        asked = (b.get("ext") or "").lower().lstrip(".")
        if asked == "mpeg":
            asked = "mp3"
        ext = next((e for e in SOUND_EXT if e == asked), None)   # our own spelling, never the request's
        if not ext:
            raise ApiError("Use an MP3, WAV, OGG or M4A sound file.")
        raw = base64.b64decode(m.group(3))
        if len(raw) > MAX_SOUND:
            raise ApiError("That sound is bigger than 1 MB. Use a shorter sound.")
        snd = {"id": new_id() + new_id()[:4], "name": name, "ext": ext, "size": len(raw), "created": now()}
        atomic_write(sound_file(snd), raw)
        lst.append(snd)
        changed()
        return {"ok": True, "id": snd["id"]}

    def POST_me_sound_rename(self, q):
        me = self.me(q, True)
        b = self.body_json()
        for x in me.get("sounds", []):
            if x["id"] == b.get("id"):
                x["name"] = (b.get("name") or "").strip()[:40] or x["name"]
                changed()
                return {"ok": True}
        raise ApiError("Sound not found.")

    def POST_me_sound_delete(self, q):
        me = self.me(q, True)
        b = self.body_json()
        keep = []
        for x in me.get("sounds", []):
            if x["id"] == b.get("id"):
                delete_sound_file(x)
            else:
                keep.append(x)
        me["sounds"] = keep
        changed()
        return {"ok": True}

    def serve_sound(self, path, q):
        m = re.fullmatch(r"/snd/([0-9a-f]+)\.(mp3|wav|ogg|m4a)", path)
        if not m:
            raise ApiError("Not found.", 404)
        with lock:
            me = self.me(q)
            snd = next((x for x in me.get("sounds", []) if x["id"] == m.group(1)), None)
            if not snd:
                raise ApiError("Sound not found.", 404)
            fp = sound_file(snd)
        if not os.path.exists(fp):
            raise ApiError("Sound not found.", 404)
        with open(fp, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", SOUND_EXT[snd["ext"]])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private, max-age=31536000")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    # ============================================================ Android app (N-Messages)
    def GET_android(self, q):
        return {"apk": apk_info(), "popup": state["settings"].get("android_popup", True), "changelog": changelog_entries()}

    def GET_app_hello(self, q):
        return {"app": "nomad-messages", "version": APP_VERSION, "server_id": server_id,
                "name": state["settings"].get("server_name") or "Nomad Messages",
                "setup": len(state["people"]) == 0}

    def GET_app_pin(self, q):
        """The signed-in person's scrambled PIN, so the phone can check it offline."""
        me = self.me(q)
        return {"id": me["id"], "salt": me.get("pin_salt"), "hash": me.get("pin_hash"),
                "no_pin": bool(me.get("no_pin")), "role": me.get("role")}

    def GET_app_sync(self, q):
        """Everything the phone keeps, changed since a revision (background sync doesn't count as use)."""
        me = self.me(q)
        since = int((q.get("since") or ["0"])[0] or 0)
        force = set((q.get("full") or [""])[0].split(","))
        convs, msgs, full, reads = [], {}, [], {}
        for c in state["conversations"]:
            if not is_member(c, me["id"]):
                continue
            raw = {k: c.get(k) for k in ("id", "type", "name", "emoji", "picture", "created_by", "created",
                                         "purge_rev")}
            raw["members"] = members(c)
            raw["mesh"] = conv_mesh_label(c)
            raw["mcore"] = mc_label(c)
            raw["pinned"] = c["id"] in state["pinned"].get(me["id"], [])
            convs.append(raw)
            lst = state["messages"].get(c["id"], [])
            if since == 0 or c.get("purge_rev", 0) > since or c["id"] in force:
                full.append(c["id"])
                msgs[c["id"]] = [msg_view(m) for m in lst]
            else:
                ch = [msg_view(m) for m in lst if m.get("mrev", 0) > since]
                if ch:
                    msgs[c["id"]] = ch
            reads[c["id"]] = state["reads"].get(c["id"], {})
        v = state_view(me)
        v.pop("conversations", None)
        v.update({"since": since, "convs": convs, "msgs": msgs, "full": full, "reads": reads,
                  "server_id": server_id})
        return v

    def GET_app_notify(self, q):
        """For the phone's background service: new messages since a time, and which chats were read."""
        me = self.me(q)
        since = float((q.get("since") or ["0"])[0] or 0)
        t = now()
        items, read = [], []
        names = {p["id"]: p["name"] for p in state["people"]}
        for c in state["conversations"]:
            if not is_member(c, me["id"]):
                continue
            lst = state["messages"].get(c["id"], [])
            rd = state["reads"].get(c["id"], {}).get(me["id"], 0)
            unread = [m for m in lst if m["ts"] > rd and m["from"] != me["id"] and not m.get("deleted")]
            if not unread:
                read.append(c["id"])
            if since <= 0:
                continue
            for m in unread:
                if m["ts"] > since:
                    items.append({"conv": c["id"], "title": conv_title(c, me), "type": c["type"],
                                  "id": m["id"], "from": names.get(m["from"], "Someone"), "ts": m["ts"],
                                  "text": (m.get("text") or "")[:300],
                                  "pics": len([p for p in m.get("pics", []) if not p.get("removed")])})
        items.sort(key=lambda x: x["ts"])
        return {"now": t, "items": items[-50:], "read": read, "rev": state["rev"], "apk": apk_info(),
                "me": me["id"], "reacts": reactions_for(me, since, 20) if since > 0 else []}

    def GET_export_conv(self, q):
        me = self.me(q)
        c = conv((q.get("id") or [""])[0])
        if not c or not can_view(c, me):
            raise ApiError("You can only export conversations you're in.", 403)
        fmt = (q.get("fmt") or ["html"])[0]
        off = int((q.get("tz") or ["0"])[0])
        ctype, data, ext = export_conversation(c, fmt, off)
        safe = re.sub(r"[^\w-]+", "-", conv_title(c, me)).strip("-")[:40] or "conversation"
        fname = "nomad-messages-%s-%s.%s" % (safe, datetime.now().strftime("%Y-%m-%d"), ext)
        self.send(200, data, ctype, {"Content-Disposition": "attachment; filename=\"%s\"; filename*=UTF-8''%s"
                                     % (fname.encode("ascii", "replace").decode(), quote(fname))})


# ---------------------------------------------------------------- command line helpers
def cli(args):
    load()
    if args[0] == "list-people":
        for p in active_people():
            print("%-20s %-7s %s" % (p["name"], p.get("role"), "no PIN" if p.get("no_pin") else
                                     ("PIN set" if p.get("pin_hash") else "no PIN set yet")))
        return
    if args[0] == "reset-pin" and len(args) == 3:
        p = next((x for x in active_people() if x["name"].lower() == args[1].lower()), None)
        if not p:
            print("No person named", args[1])
            sys.exit(1)
        if not valid_pin(args[2]):
            print("PIN must be 4 to 8 digits")
            sys.exit(1)
        # Ask the running server to do it so nothing is overwritten.
        tok = secrets.token_hex(16)
        open(os.path.join(DATA, ".reset-" + tok), "w").write(json.dumps({"name": p["name"], "pin": args[2]}))
        print("Asked Nomad Messages to set a temporary PIN for", p["name"], "- it takes up to 5 seconds.")
        return
    print("Commands: list-people | reset-pin \"Name\" 1234")


def reset_watcher():
    while True:
        time.sleep(3)
        try:
            for f in os.listdir(DATA):
                if f.startswith(".reset-"):
                    fp = os.path.join(DATA, f)
                    try:
                        d = json.load(open(fp))
                    finally:
                        os.remove(fp)
                    with lock:
                        p = next((x for x in active_people() if x["name"].lower() == d["name"].lower()), None)
                        if p and valid_pin(d["pin"]):
                            p["pin_salt"], p["pin_hash"] = hash_pin(d["pin"])
                            p["must_change"] = True
                            p["no_pin"] = False
                            fails.pop(p["id"], None)
                            changed()
                            log("temporary PIN set for", p["name"])
        except Exception as e:
            log("reset watcher:", e)


def main():
    if len(sys.argv) > 1:
        return cli(sys.argv[1:])
    load()
    mesh_pos_load()
    with lock:
        if state["people"]:
            ensure_everyone()
            save()
    for fn in (nightly_worker, session_worker, reset_watcher, mesh_worker, mesh_pos_worker, mc_worker):
        threading.Thread(target=fn, daemon=True).start()
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    srv.daemon_threads = True
    log("%s %s listening on port %d (data in %s)" % (APP_NAME, APP_VERSION, PORT, DATA_ROOT))
    srv.serve_forever()


if __name__ == "__main__":
    main()
