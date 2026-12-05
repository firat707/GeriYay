# Lisansüstü Bilimsel Araştırma Yöntemleri — Merkezi Veri Tabanı ve Web Sunucusu
# FastAPI + SQLite + Telemetri Kayıt Motoru (Hugging Face 7860 Portu Uyumlu)

import os
import json
import time
import csv
import io
import secrets
import asyncio
import sqlite3
import urllib.request
from datetime import datetime, timezone
from typing import Optional
from fastapi import FastAPI, HTTPException, Depends, Header, Request
from fastapi.responses import FileResponse, StreamingResponse, JSONResponse
from pydantic import BaseModel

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
    for path in ("/data", os.path.join(os.getcwd(), "data"), "./data", "/tmp/geriyay-data"):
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
}

def init_db():
    conn = sqlite3.connect(DB_FILE)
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
                wall_time_sec REAL
            )
        """)
        existing = {row[1] for row in cursor.execute("PRAGMA table_info(session_records)").fetchall()}
        for column, declaration in NEW_COLUMNS.items():
            if column not in existing:
                cursor.execute(f"ALTER TABLE session_records ADD COLUMN {column} {declaration}")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_session_client_record ON session_records(client_record_id)")
        conn.commit()
    finally:
        conn.close()

init_db()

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
    }
    try:
        conn = sqlite3.connect(DB_FILE)
        try:
            cursor = conn.cursor()
            if client_record_id:
                existing_id = cursor.execute(
                    "SELECT id FROM session_records WHERE client_record_id = ? LIMIT 1",
                    (client_record_id,),
                ).fetchone()
                if existing_id:
                    return {
                        "status": "success",
                        "message": "Bu seans kaydı zaten mevcut; mükerrer kayıt atlandı.",
                        "serverTimestamp": server_now,
                        "sheetForwarded": False,
                        "sheetConfigured": bool(SHEET_WEBHOOK_URL),
                        "deduplicated": True,
                    }
            columns = ", ".join(record.keys())
            placeholders = ", ".join("?" for _ in record)
            cursor.execute(
                f"INSERT INTO session_records ({columns}) VALUES ({placeholders})",
                tuple(record.values()),
            )
            conn.commit()
        finally:
            conn.close()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Veri tabanı kayıt hatası: {exc}")

    sheet_ok = await asyncio.to_thread(forward_to_sheet, record)
    return {
        "status": "success",
        "message": "Oturum verisi merkezi veri tabanına kalıcı olarak işlendi.",
        "serverTimestamp": server_now,
        "sheetForwarded": sheet_ok,
        "sheetConfigured": bool(SHEET_WEBHOOK_URL),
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
    return {
        "dataDir": DATA_DIR,
        "persistent": DATA_PERSISTENT,
        "databaseFile": DB_FILE,
        "sheetsConfigured": bool(SHEET_WEBHOOK_URL),
        "passwordConfigured": bool(RESEARCHER_PASSWORD),
    }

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
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute("SELECT * FROM session_records ORDER BY id DESC").fetchall()
    finally:
        conn.close()

    sessions = []
    for r in rows:
        item = dict(r)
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
        })

    return {"status": "success", "count": len(sessions), "records": sessions}

@app.get("/api/admin/export_csv")
async def export_master_csv(_: str = Depends(require_researcher)):
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute("SELECT * FROM session_records ORDER BY id ASC").fetchall()
    finally:
        conn.close()

    if not rows:
        raise HTTPException(status_code=404, detail="Henüz kaydedilmiş veri bulunmuyor.")

    output = io.StringIO()
    output.write("\ufeff")
    writer = csv.writer(output, delimiter=',', quoting=csv.QUOTE_MINIMAL)
    writer.writerow(rows[0].keys())
    for row in rows:
        writer.writerow(row)

    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv; charset=utf-8")
    response.headers["Content-Disposition"] = (
        f"attachment; filename=GeriYayilim_Master_Data_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    )
    return response

@app.get("/api/admin/export_json")
async def export_telemetry_json(_: str = Depends(require_researcher)):
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute("SELECT * FROM session_records ORDER BY id ASC").fetchall()
    finally:
        conn.close()

    return JSONResponse(content={
        "studyMetadata": {
            "title": "Geri Yayılımlı Öğrenme Modeli",
            "exportDate": datetime.now().isoformat(),
            "storage": {"dataDir": DATA_DIR, "persistent": DATA_PERSISTENT},
        },
        "records": [dict(r) for r in rows],
    })

@app.delete("/api/admin/clear_data")
async def clear_database(_: str = Depends(require_researcher)):
    try:
        conn = sqlite3.connect(DB_FILE)
        try:
            conn.execute("DELETE FROM session_records")
            conn.commit()
        finally:
            conn.close()
        return {"status": "success", "message": "Tüm veriler kalıcı olarak silindi."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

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
