# Lisansüstü Bilimsel Araştırma Yöntemleri — Merkezi Veri Tabanı ve Web Sunucusu
# FastAPI + MongoDB Atlas (birincil) / SQLite (yedek) + Telemetri Kayıt Motoru
# Hugging Face 7860 Portu Uyumlu

import os
import re
import json
import time
import csv
import io
import secrets
import hashlib
import asyncio
import sqlite3
import urllib.request
from datetime import datetime, timezone
from typing import Optional
from fastapi import FastAPI, HTTPException, Depends, Header, Request
from fastapi.responses import FileResponse, StreamingResponse, JSONResponse
from pydantic import BaseModel

try:
    from pymongo import MongoClient
    from pymongo.errors import DuplicateKeyError, PyMongoError, OperationFailure
except ImportError:  # pymongo kurulu değilse SQLite ile çalışmaya devam edilir.
    MongoClient = None
    DuplicateKeyError = PyMongoError = OperationFailure = Exception

app = FastAPI(title="Geri Yayilimli Ogrenme Lisansustu Arastirma Platformu")

@app.middleware("http")
async def disable_static_cache(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path.lower()
    if path == "/" or path.endswith((".html", ".js", ".css")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
    return response

def _resolve_data_dir():
    # /data yalnızca Linux/Hugging Face ortamında (bucket mount) kullanılır. Windows'ta
    # "/data" sürücü köküne (C:\data) çözüldüğü için yerel çalışmada atlanır.
    candidates = [] if os.name == "nt" else ["/data"]
    candidates += [os.path.join(os.getcwd(), "data"), "./data", "/tmp/geriyay-data"]
    for path in candidates:
        try:
            os.makedirs(path, exist_ok=True)
            probe = os.path.join(path, ".write_probe")
            with open(probe, "w", encoding="utf-8") as probe_file:
                probe_file.write("ok")
            os.remove(probe)
            return path
        except Exception:
            continue
    raise RuntimeError("Yazılabilir veri dizini bulunamadı.")


DATA_DIR = _resolve_data_dir()
DATA_PERSISTENT = DATA_DIR == "/data"
DB_FILE = os.path.join(DATA_DIR, "research_database.sqlite")

# Şifre yalnızca Hugging Face Secret üzerinden okunur; kodda varsayılan şifre yoktur.
RESEARCHER_PASSWORD = os.environ.get("RESEARCHER_PASSWORD", "").strip()
SHEET_WEBHOOK_URL = os.environ.get("GOOGLE_SHEET_WEBHOOK_URL", "").strip()
# MongoDB Atlas bağlantısı da yalnızca Secret üzerinden okunur. URI'deki kullanıcı adı/şifre
# kod içine veya README'ye yazılmaz.
MONGODB_URI = os.environ.get("MONGODB_URI", "").strip()
MONGODB_DB = (os.environ.get("MONGODB_DB", "geriyay").strip() or "geriyay")

TOKEN_TTL_SEC = 12 * 60 * 60
ACTIVE_TOKENS = {}

# -----------------------------------------------------------------------------
# SQLite Database Initialization
# -----------------------------------------------------------------------------
NEW_COLUMNS = {
    "client_record_id": "TEXT",
    "bp_time_l3_sec": "REAL",
    "bp_time_l2_sec": "REAL",
    "bp_time_l1_sec": "REAL",
    "bp_time_l0_sec": "REAL",
    "survey_duration_sec": "REAL",
    "server_timestamp": "TEXT",
    "tab_switches": "INTEGER DEFAULT 0",
    "hidden_time_sec": "REAL DEFAULT 0",
    "device_type": "TEXT",
    "scenario_order": "TEXT",
    "away_time_sec": "REAL",
    "wall_time_sec": "REAL",
    "transition_time_sec": "REAL",
}

def derive_client_record_id(item: dict) -> str:
    """Kimliği olmayan eski kayıtlar için alanlardan kararlı bir kimlik üretir."""
    seed = "|".join(str(item.get(key) or "") for key in (
        "participant_id", "scenario_id", "epoch", "timestamp", "total_time_sec", "learner_output",
    ))
    return "auto-" + hashlib.sha1(seed.encode("utf-8")).hexdigest()[:32]


def backfill_client_record_ids(cursor):
    rows = cursor.execute(
        "SELECT id, participant_id, scenario_id, epoch, timestamp, total_time_sec, learner_output "
        "FROM session_records WHERE client_record_id IS NULL OR client_record_id = ''"
    ).fetchall()
    for row in rows:
        record_key = {
            "participant_id": row[1], "scenario_id": row[2], "epoch": row[3],
            "timestamp": row[4], "total_time_sec": row[5], "learner_output": row[6],
        }
        cursor.execute(
            "UPDATE session_records SET client_record_id = ? WHERE id = ?",
            (derive_client_record_id(record_key), row[0]),
        )


def logical_record_key(item: dict) -> str:
    """Katılımcı + vaka + döngü çalışmada tek kez görülür; asıl tekilleştirme anahtarı budur.

    Eski sürümlerde deneme kimliği değişince aynı döngü farklı istemci kimlikleriyle
    kaydedilebiliyordu. Bu yüzden yalnızca client_record_id'ye güvenmek yetmez.
    """
    participant_id = str(item.get("participant_id") or "").strip()
    scenario_id = str(item.get("scenario_id") or "").strip()
    epoch = item.get("epoch")
    if participant_id and scenario_id and epoch not in (None, ""):
        return f"logical:{participant_id}|{scenario_id}|{epoch}"
    return item.get("client_record_id") or derive_client_record_id(item)


def dedupe_record_dicts(items):
    """Aynı seans kaydının birden çok kez dönmesini engeller (en yeni kayıt korunur)."""
    unique = {}
    for item in items:
        if not item.get("client_record_id"):
            item["client_record_id"] = derive_client_record_id(item)
        unique[logical_record_key(item)] = item
    return list(unique.values())


def init_sqlite_db(path):
    conn = sqlite3.connect(path)
    try:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS session_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                participant_id TEXT,
                education_level TEXT,
                prior_experience TEXT,
                department TEXT,
                scenario_id TEXT,
                scenario_topic TEXT,
                epoch INTEGER,
                time_phase1_sec REAL,
                time_phase2_sec REAL,
                time_phase3_sec REAL,
                time_phase4_sec REAL,
                total_time_sec REAL,
                pre_confidence REAL,
                loss_score REAL,
                mce_score REAL,
                paas_effort INTEGER,
                epistemic_clarity INTEGER,
                learner_output TEXT,
                root_layer TEXT,
                updated_schema_rule TEXT,
                qualitative_feedback TEXT,
                timestamp TEXT,
                post_confidence REAL,
                dissonance_time_sec REAL,
                backprop_errors INTEGER,
                backprop_log TEXT,
                bp_time_l3_sec REAL,
                bp_time_l2_sec REAL,
                bp_time_l1_sec REAL,
                bp_time_l0_sec REAL,
                survey_duration_sec REAL,
                server_timestamp TEXT,
                tab_switches INTEGER DEFAULT 0,
                hidden_time_sec REAL DEFAULT 0,
                device_type TEXT,
                scenario_order TEXT,
                away_time_sec REAL,
                wall_time_sec REAL,
                transition_time_sec REAL
            )
        """)
        existing = {row[1] for row in cursor.execute("PRAGMA table_info(session_records)").fetchall()}
        for column, declaration in NEW_COLUMNS.items():
            if column not in existing:
                cursor.execute(f"ALTER TABLE session_records ADD COLUMN {column} {declaration}")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_session_client_record ON session_records(client_record_id)")
        backfill_client_record_ids(cursor)
        conn.commit()
    finally:
        conn.close()


def safe_error(exc) -> str:
    """Hata metnindeki bağlantı parolasını maskeleyerek kısa bir açıklama döndürür."""
    text = re.sub(r"://[^@\s]+@", "://***@", str(exc))
    return text[:300]


class SQLiteStore:
    """Yerel/yedek depolama. MongoDB tanımlı değilse veya erişilemezse kullanılır."""

    backend = "sqlite"

    def __init__(self, path, persistent=False):
        self.path = path
        self.data_dir = os.path.dirname(path) or "."
        self.persistent = persistent
        init_sqlite_db(self.path)

    def add(self, record: dict) -> bool:
        """Kaydı ekler. Aynı kayıt zaten varsa True (mükerrer) döndürür."""
        conn = sqlite3.connect(self.path)
        try:
            cursor = conn.cursor()
            client_record_id = record.get("client_record_id")
            if client_record_id:
                exists = cursor.execute(
                    "SELECT id FROM session_records WHERE client_record_id = ? LIMIT 1",
                    (client_record_id,),
                ).fetchone()
                if exists:
                    return True
            participant_id = str(record.get("participant_id") or "").strip()
            scenario_id = str(record.get("scenario_id") or "").strip()
            epoch = record.get("epoch")
            if participant_id and scenario_id and epoch not in (None, ""):
                exists = cursor.execute(
                    "SELECT id FROM session_records "
                    "WHERE participant_id = ? AND scenario_id = ? AND epoch = ? LIMIT 1",
                    (participant_id, scenario_id, epoch),
                ).fetchone()
                if exists:
                    return True
            columns = ", ".join(record.keys())
            placeholders = ", ".join("?" for _ in record)
            cursor.execute(
                f"INSERT INTO session_records ({columns}) VALUES ({placeholders})",
                tuple(record.values()),
            )
            conn.commit()
            return False
        finally:
            conn.close()

    def all_records(self):
        conn = sqlite3.connect(self.path)
        conn.row_factory = sqlite3.Row
        try:
            return [dict(row) for row in conn.execute(
                "SELECT * FROM session_records ORDER BY id ASC"
            ).fetchall()]
        finally:
            conn.close()

    def clear(self):
        conn = sqlite3.connect(self.path)
        try:
            conn.execute("DELETE FROM session_records")
            conn.commit()
        finally:
            conn.close()

    def status(self):
        return {
            "backend": self.backend,
            "persistent": self.persistent,
            "dataDir": self.data_dir,
            "databaseFile": self.path,
        }


class MongoStore:
    """MongoDB Atlas birincil depolama. Kayıtlar Space yeniden kurulsa da korunur."""

    backend = "mongodb"

    def __init__(self, uri, dbname, sqlite_path=None):
        if MongoClient is None:
            raise RuntimeError("pymongo kurulu değil; requirements.txt içindeki pymongo ve dnspython kurulmalı.")
        self.dbname = dbname
        self.sqlite_path = sqlite_path
        self.persistent = True
        self.client = MongoClient(
            uri,
            appname="GeriYay",
            serverSelectionTimeoutMS=6000,
            connectTimeoutMS=6000,
            socketTimeoutMS=20000,
        )
        self.client.admin.command("ping")
        self.db = self.client[dbname]
        self.collection = self.db["session_records"]
        self.collection.create_index("client_record_id", name="client_record_id_idx")
        if sqlite_path:
            self._migrate_from_sqlite(sqlite_path)
        self._backfill_and_dedupe()
        try:
            self.collection.create_index("logical_key", unique=True, name="logical_key_unique")
        except (OperationFailure, PyMongoError) as exc:
            print(f"[MongoDB] benzersiz indeks oluşturulamadı: {safe_error(exc)}", flush=True)

    def _migrate_from_sqlite(self, path):
        """Daha önce SQLite'a yazılmış kayıtları MongoDB'ye taşır (varsa atlar)."""
        if not os.path.isfile(path):
            return
        try:
            conn = sqlite3.connect(path)
            conn.row_factory = sqlite3.Row
            rows = [dict(row) for row in conn.execute(
                "SELECT * FROM session_records ORDER BY id ASC"
            ).fetchall()]
            conn.close()
        except Exception as exc:
            print(f"[MongoDB] SQLite okunamadı: {safe_error(exc)}", flush=True)
            return
        # Aynı vaka/döngü birden çok satırsa en yeni SQLite kaydı esas alınır.
        latest = {}
        for row in rows:
            row.pop("id", None)
            if not row.get("client_record_id"):
                row["client_record_id"] = derive_client_record_id(row)
            row["logical_key"] = logical_record_key(row)
            latest[row["logical_key"]] = row
        migrated = 0
        for row in latest.values():
            try:
                result = self.collection.update_one(
                    {"logical_key": row["logical_key"]},
                    {"$setOnInsert": row},
                    upsert=True,
                )
                if result.upserted_id is not None:
                    migrated += 1
            except DuplicateKeyError:
                continue
            except PyMongoError as exc:
                print(f"[MongoDB] SQLite aktarımı durduruldu: {safe_error(exc)}", flush=True)
                break
        if migrated:
            print(f"[MongoDB] SQLite'dan {migrated} kayıt aktarıldı.", flush=True)

    def _backfill_and_dedupe(self):
        """Eski kayıtlara kimlik/anahtar ekler; aynı vaka-döngünün fazlalarını siler."""
        seen = {}
        for doc in list(self.collection.find({}).sort("_id", 1)):
            logical = logical_record_key(doc)
            update = {}
            if not doc.get("client_record_id"):
                update["client_record_id"] = derive_client_record_id(doc)
            if doc.get("logical_key") != logical:
                update["logical_key"] = logical
            if update:
                self.collection.update_one({"_id": doc["_id"]}, {"$set": update})
            older = seen.get(logical)
            if older is not None:
                self.collection.delete_one({"_id": older})
            seen[logical] = doc["_id"]

    def add(self, record: dict) -> bool:
        record = dict(record)
        record["logical_key"] = logical_record_key(record)
        checks = [{"logical_key": record["logical_key"]}]
        if record.get("client_record_id"):
            checks.append({"client_record_id": record["client_record_id"]})
        if self.collection.find_one({"$or": checks}, {"_id": 1}):
            return True
        try:
            self.collection.insert_one(record)
        except DuplicateKeyError:
            return True
        return False

    def all_records(self):
        rows = []
        for doc in self.collection.find({}).sort("_id", 1):
            doc = dict(doc)
            doc["id"] = str(doc.pop("_id"))
            doc.pop("logical_key", None)
            rows.append(doc)
        return rows

    def clear(self):
        self.collection.delete_many({})
        # Eski SQLite kopyası yeniden taşınmasın diye o da temizlenir.
        if self.sqlite_path and os.path.isfile(self.sqlite_path):
            try:
                conn = sqlite3.connect(self.sqlite_path)
                conn.execute("DELETE FROM session_records")
                conn.commit()
                conn.close()
            except Exception as exc:
                print(f"[MongoDB] SQLite kopyası temizlenemedi: {safe_error(exc)}", flush=True)

    def status(self):
        connected = True
        try:
            self.client.admin.command("ping")
        except Exception:
            connected = False
        return {
            "backend": self.backend,
            "persistent": True,
            "dataDir": "MongoDB Atlas",
            "database": self.dbname,
            "databaseFile": None,
            "connected": connected,
        }


MONGO_ERROR = ""


def build_store():
    global MONGO_ERROR
    if MONGODB_URI and MongoClient is not None:
        try:
            store = MongoStore(MONGODB_URI, MONGODB_DB, DB_FILE)
            MONGO_ERROR = ""
            return store
        except Exception as exc:
            MONGO_ERROR = safe_error(exc)
            print(f"[MongoDB] bağlantı kurulamadı; SQLite yedeği kullanılıyor: {MONGO_ERROR}", flush=True)
    return SQLiteStore(DB_FILE, DATA_PERSISTENT)


STORE = build_store()
_mongo_retry_at = 0.0


def get_store():
    """MongoDB bağlantısı sonradan düzelirse 60 sn'de bir yeniden denenir."""
    global STORE, _mongo_retry_at
    if MONGODB_URI and MongoClient is not None and STORE.backend != "mongodb":
        now = time.time()
        if now - _mongo_retry_at >= 60:
            _mongo_retry_at = now
            STORE = build_store()
    return STORE

# -----------------------------------------------------------------------------
# Authentication (sunucu tarafı token)
# -----------------------------------------------------------------------------
def require_researcher(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Yetkisiz erişim: araştırmacı tokeni gerekli.")
    token = authorization[len("Bearer "):].strip()
    issued_at = ACTIVE_TOKENS.get(token)
    if issued_at is None or time.time() - issued_at > TOKEN_TTL_SEC:
        ACTIVE_TOKENS.pop(token, None)
        raise HTTPException(status_code=401, detail="Oturum süresi doldu. Lütfen tekrar giriş yapınız.")
    return token

def ensure_password_configured():
    if not RESEARCHER_PASSWORD:
        raise HTTPException(
            status_code=503,
            detail="RESEARCHER_PASSWORD tanımlı değil. HF Space > Settings > Secrets üzerinden bir şifre belirleyiniz."
        )

def forward_to_sheet(record: dict) -> bool:
    """Katılımcı tarayıcısından değil, sunucudan Google Sheets webhook'una iletim."""
    if not SHEET_WEBHOOK_URL:
        return False
    try:
        request = urllib.request.Request(
            SHEET_WEBHOOK_URL,
            data=json.dumps(record, ensure_ascii=False).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=8) as response:
            return 200 <= response.status < 300
    except Exception as exc:
        print(f"[Google Sheets] aktarım hatası: {exc}", flush=True)
        return False

# -----------------------------------------------------------------------------
# Endpoints
# -----------------------------------------------------------------------------
@app.post("/api/submit_session")
async def submit_session(payload: dict):
    server_now = datetime.now(timezone.utc).isoformat()
    client_record_id = str(payload.get("clientRecordId") or "").strip()[:128] or None
    if not client_record_id:
        # Eski istemciler kimlik göndermiyorsa alanlardan kararlı kimlik üretilir;
        # böylece aynı yedek kaydın tekrar gönderimi mükerrer satır oluşturmaz.
        client_record_id = derive_client_record_id({
            "participant_id": payload.get("participantId"),
            "scenario_id": payload.get("scenarioId"),
            "epoch": payload.get("epoch"),
            "timestamp": payload.get("timestamp"),
            "total_time_sec": payload.get("totalTimeSec"),
            "learner_output": payload.get("learnerOutput"),
        })
    record = {
        "client_record_id": client_record_id,
        "participant_id": payload.get("participantId"),
        "education_level": payload.get("educationLevel"),
        "prior_experience": payload.get("priorExperience"),
        "department": payload.get("department"),
        "scenario_id": payload.get("scenarioId"),
        "scenario_topic": payload.get("topic"),
        "epoch": payload.get("epoch"),
        "time_phase1_sec": payload.get("timePhase1"),
        "time_phase2_sec": payload.get("timePhase2"),
        "time_phase3_sec": payload.get("timePhase3"),
        "time_phase4_sec": payload.get("timePhase4"),
        "total_time_sec": payload.get("totalTimeSec"),
        "pre_confidence": payload.get("preConfidence"),
        "loss_score": payload.get("lossScore"),
        "mce_score": payload.get("mceScore"),
        "paas_effort": payload.get("paasEffort"),
        "epistemic_clarity": payload.get("epistemicClarity"),
        "learner_output": payload.get("learnerOutput"),
        "root_layer": payload.get("rootLayer"),
        "updated_schema_rule": payload.get("updatedRule"),
        "qualitative_feedback": payload.get("qualitativeFeedback", ""),
        "timestamp": payload.get("timestamp"),
        "post_confidence": payload.get("postConfidence"),
        "dissonance_time_sec": payload.get("dissonanceTimeSec"),
        "backprop_errors": payload.get("backpropErrors"),
        "backprop_log": payload.get("backpropLog"),
        "bp_time_l3_sec": payload.get("bpTimeL3"),
        "bp_time_l2_sec": payload.get("bpTimeL2"),
        "bp_time_l1_sec": payload.get("bpTimeL1"),
        "bp_time_l0_sec": payload.get("bpTimeL0"),
        "survey_duration_sec": payload.get("surveyDurationSec"),
        "server_timestamp": server_now,
        "tab_switches": payload.get("tabSwitches", 0),
        "hidden_time_sec": payload.get("hiddenTimeSec", 0),
        "device_type": payload.get("deviceType"),
        "scenario_order": payload.get("scenarioOrder"),
        "away_time_sec": payload.get("awayTimeSec"),
        "wall_time_sec": payload.get("wallTimeSec"),
        "transition_time_sec": payload.get("transitionTimeSec"),
    }
    store = get_store()
    try:
        deduplicated = store.add(record)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Veri tabanı kayıt hatası: {safe_error(exc)}")
    if deduplicated:
        return {
            "status": "success",
            "message": "Bu vaka/döngü kaydı zaten mevcut; mükerrer kayıt atlandı.",
            "serverTimestamp": server_now,
            "sheetForwarded": False,
            "sheetConfigured": bool(SHEET_WEBHOOK_URL),
            "storageBackend": store.backend,
            "deduplicated": True,
        }

    sheet_ok = await asyncio.to_thread(forward_to_sheet, record)
    return {
        "status": "success",
        "message": "Oturum verisi merkezi veri tabanına kalıcı olarak işlendi.",
        "serverTimestamp": server_now,
        "sheetForwarded": sheet_ok,
        "sheetConfigured": bool(SHEET_WEBHOOK_URL),
        "storageBackend": store.backend,
    }

class LoginPayload(BaseModel):
    password: str

@app.post("/api/admin/login")
async def admin_login(payload: LoginPayload):
    ensure_password_configured()
    if not secrets.compare_digest(payload.password, RESEARCHER_PASSWORD):
        raise HTTPException(status_code=401, detail="Geçersiz araştırmacı şifresi")
    token = secrets.token_urlsafe(32)
    ACTIVE_TOKENS[token] = time.time()
    return {"status": "authorized", "token": token, "expiresInSec": TOKEN_TTL_SEC}

@app.get("/api/storage_status")
async def storage_status(_: str = Depends(require_researcher)):
    store = get_store()
    status = store.status()
    status.update({
        "sheetsConfigured": bool(SHEET_WEBHOOK_URL),
        "passwordConfigured": bool(RESEARCHER_PASSWORD),
        "mongoConfigured": bool(MONGODB_URI),
        "mongoConnected": store.backend == "mongodb" and status.get("connected", True),
        "mongoError": MONGO_ERROR if store.backend != "mongodb" else "",
    })
    return status

@app.post("/api/admin/test_sheet")
async def test_sheet(_: str = Depends(require_researcher)):
    if not SHEET_WEBHOOK_URL:
        raise HTTPException(status_code=404, detail="GOOGLE_SHEET_WEBHOOK_URL tanımlı değil.")
    sample = {
        "participant_id": "TEST-001",
        "scenario_topic": "Sunucu Bağlantı Testi",
        "epoch": 1,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "server_timestamp": datetime.now(timezone.utc).isoformat(),
    }
    ok = await asyncio.to_thread(forward_to_sheet, sample)
    if not ok:
        raise HTTPException(status_code=502, detail="Google Sheets webhook'una ulaşılamadı.")
    return {"status": "success", "message": "Test satırı sunucudan Google E-Tabloya gönderildi."}

@app.get("/api/admin/sessions")
async def get_all_sessions(_: str = Depends(require_researcher)):
    try:
        rows = get_store().all_records()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Veri okuma hatası: {safe_error(exc)}")

    sessions = []
    for r in dedupe_record_dicts(rows):
        item = r
        sessions.append({
            "id": item.get("id"),
            "clientRecordId": item.get("client_record_id"),
            "participantId": item.get("participant_id"),
            "educationLevel": item.get("education_level"),
            "priorExperience": item.get("prior_experience"),
            "department": item.get("department"),
            "scenarioId": item.get("scenario_id"),
            "topic": item.get("scenario_topic"),
            "epoch": item.get("epoch"),
            "timePhase1": item.get("time_phase1_sec"),
            "timePhase2": item.get("time_phase2_sec"),
            "timePhase3": item.get("time_phase3_sec"),
            "timePhase4": item.get("time_phase4_sec"),
            "totalTimeSec": item.get("total_time_sec"),
            "preConfidence": item.get("pre_confidence"),
            "lossScore": item.get("loss_score"),
            "mceScore": item.get("mce_score"),
            "paasEffort": item.get("paas_effort"),
            "epistemicClarity": item.get("epistemic_clarity"),
            "learnerOutput": item.get("learner_output"),
            "rootLayer": item.get("root_layer"),
            "updatedRule": item.get("updated_schema_rule"),
            "qualitativeFeedback": item.get("qualitative_feedback"),
            "timestamp": item.get("timestamp"),
            "serverTimestamp": item.get("server_timestamp"),
            "postConfidence": item.get("post_confidence"),
            "dissonanceTimeSec": item.get("dissonance_time_sec"),
            "backpropErrors": item.get("backprop_errors"),
            "backpropLog": item.get("backprop_log"),
            "bpTimeL3": item.get("bp_time_l3_sec"),
            "bpTimeL2": item.get("bp_time_l2_sec"),
            "bpTimeL1": item.get("bp_time_l1_sec"),
            "bpTimeL0": item.get("bp_time_l0_sec"),
            "surveyDurationSec": item.get("survey_duration_sec"),
            "tabSwitches": item.get("tab_switches", 0),
            "hiddenTimeSec": item.get("hidden_time_sec", 0),
            "deviceType": item.get("device_type"),
            "scenarioOrder": item.get("scenario_order"),
            "awayTimeSec": item.get("away_time_sec"),
            "wallTimeSec": item.get("wall_time_sec"),
            "transitionTimeSec": item.get("transition_time_sec"),
        })

    # En yeni kayıt önce görünsün (id ASC ile tekilleştirildikten sonra ters çevrilir).
    sessions.reverse()
    return {"status": "success", "count": len(sessions), "records": sessions}

@app.get("/api/admin/export_csv")
async def export_master_csv(_: str = Depends(require_researcher)):
    try:
        rows = dedupe_record_dicts(get_store().all_records())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Veri okuma hatası: {safe_error(exc)}")

    if not rows:
        raise HTTPException(status_code=404, detail="Henüz kaydedilmiş veri bulunmuyor.")

    output = io.StringIO()
    output.write("\ufeff")
    writer = csv.writer(output, delimiter=',', quoting=csv.QUOTE_MINIMAL)
    writer.writerow(rows[0].keys())
    for row in rows:
        writer.writerow(row.values())

    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv; charset=utf-8")
    response.headers["Content-Disposition"] = (
        f"attachment; filename=GeriYayilim_Master_Data_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    )
    return response

@app.get("/api/admin/export_json")
async def export_telemetry_json(_: str = Depends(require_researcher)):
    store = get_store()
    try:
        rows = dedupe_record_dicts(store.all_records())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Veri okuma hatası: {safe_error(exc)}")

    return JSONResponse(content={
        "studyMetadata": {
            "title": "Geri Yayılımlı Öğrenme Modeli",
            "exportDate": datetime.now().isoformat(),
            "storage": store.status(),
        },
        "records": rows,
    })

@app.delete("/api/admin/clear_data")
async def clear_database(_: str = Depends(require_researcher)):
    try:
        get_store().clear()
        return {"status": "success", "message": "Tüm veriler kalıcı olarak silindi."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Silme hatası: {safe_error(exc)}")

# -----------------------------------------------------------------------------
# Static File Hosting — yalnızca açıkça izin verilen dosyalar (veritabanı dışarıya kapalı)
# -----------------------------------------------------------------------------
STATIC_FILES = {"app.js": "application/javascript", "style.css": "text/css", "favicon.ico": "image/x-icon"}

@app.get("/")
async def serve_index():
    return FileResponse("index.html", media_type="text/html")

@app.get("/{filename}")
async def serve_static(filename: str):
    media_type = STATIC_FILES.get(filename)
    if not media_type or not os.path.isfile(filename):
        raise HTTPException(status_code=404, detail="Dosya bulunamadı.")
    return FileResponse(filename, media_type=media_type)

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 7860))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=False)
