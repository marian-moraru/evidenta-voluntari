from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import re
import random
import logging
from pathlib import Path
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date, time

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

SUBUNITATI = [
    "Detașamentul de Pompieri Pitești",
    "Detașamentul de Pompieri Bradu",
    "Detașamentul de Pompieri Curtea de Argeș",
    "Detașamentul de Pompieri Câmpulung",
    "Secția de Pompieri Costești",
    "Secția de Pompieri Topoloveni",
]

# ---------------- Models ----------------

class Volunteer(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nume: str
    prenume: str
    telefon: str
    seria_luna: Optional[str] = None
    seria_an: Optional[str] = None
    subunitate: str
    pin: str
    status: str = "activ"
    rol: str = "voluntar"
    ore_cumulate: float = 0
    modul_1: bool = False
    modul_2: bool = False
    modul_14_saptamani: bool = False
    curs_stingere: bool = False
    alte_cursuri: List[str] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class VolunteerCreate(BaseModel):
    nume: str
    prenume: str
    telefon: str
    seria_luna: Optional[str] = None
    seria_an: Optional[str] = None
    subunitate: str
    status: str = "activ"
    rol: str = "voluntar"
    modul_1: bool = False
    modul_2: bool = False
    modul_14_saptamani: bool = False
    curs_stingere: bool = False
    alte_cursuri: List[str] = []

    @field_validator('telefon')
    @classmethod
    def validate_telefon(cls, v):
        if not re.fullmatch(r'07\d{8}', v):
            raise ValueError('Telefonul trebuie să aibă exact 10 cifre și să înceapă cu 07')
        return v

    @field_validator('subunitate')
    @classmethod
    def validate_subunitate(cls, v):
        if v not in SUBUNITATI:
            raise ValueError('Subunitate invalidă')
        return v


class VolunteerUpdate(BaseModel):
    nume: Optional[str] = None
    prenume: Optional[str] = None
    telefon: Optional[str] = None
    seria_luna: Optional[str] = None
    seria_an: Optional[str] = None
    subunitate: Optional[str] = None
    status: Optional[str] = None
    rol: Optional[str] = None
    modul_1: Optional[bool] = None
    modul_2: Optional[bool] = None
    modul_14_saptamani: Optional[bool] = None
    curs_stingere: Optional[bool] = None
    alte_cursuri: Optional[List[str]] = None


class Activity(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    titlu: str
    data: str  # ISO date YYYY-MM-DD
    locatie: str
    ora_inceput: str  # HH:MM
    ora_sfarsit: str  # HH:MM
    nr_maxim_participanti: int = 0
    status: str = "Planificată"
    checkin_code: str = Field(default_factory=lambda: f"{random.randint(0, 999999):06d}")
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class ActivityCreate(BaseModel):
    titlu: str
    data: str
    locatie: str
    ora_inceput: str
    ora_sfarsit: str
    nr_maxim_participanti: int = 0
    status: str = "Planificată"
    volunteer_ids: List[str] = []


class ActivityUpdate(BaseModel):
    titlu: Optional[str] = None
    data: Optional[str] = None
    locatie: Optional[str] = None
    ora_inceput: Optional[str] = None
    ora_sfarsit: Optional[str] = None
    nr_maxim_participanti: Optional[int] = None
    status: Optional[str] = None
    volunteer_ids: Optional[List[str]] = None


class Enrollment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    volunteer_id: str
    activity_id: str
    data_inscrierii: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    checked_in: bool = False
    checkin_at: Optional[str] = None
    checkin_method: Optional[str] = None  # "qr" | "manual"


class Announcement(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    body: str
    priority: str = "normal"  # "normal" | "important"
    created_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class AnnouncementCreate(BaseModel):
    title: str
    body: str
    priority: str = "normal"
    created_by: str  # admin volunteer id


class Notification(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    volunteer_id: str
    type: str  # "activity_new" | "shift_confirmed" | "shift_rejected" | "announcement"
    title: str
    body: str = ""
    ref_id: Optional[str] = None
    read: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Shift(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    volunteer_id: str
    tip_tura: str
    durata_tura: str
    data_tura: str
    status: str = "În așteptare"
    ore_calculate: float = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class ShiftCreate(BaseModel):
    volunteer_id: str
    tip_tura: str
    durata_tura: str
    data_tura: str


class LoginRequest(BaseModel):
    pin: str


# ---------------- Helpers ----------------

def clean(doc):
    if doc is None:
        return None
    doc.pop('_id', None)
    return doc


async def generate_unique_pin() -> str:
    for _ in range(1000):
        pin = f"{random.randint(0, 9999):04d}"
        exists = await db.volunteers.find_one({"pin": pin}, {"_id": 0})
        if not exists:
            return pin
    raise HTTPException(500, "Nu s-a putut genera un PIN unic")


def hours_between(start: str, end: str) -> float:
    try:
        sh, sm = map(int, start.split(":"))
        eh, em = map(int, end.split(":"))
        s = sh * 60 + sm
        e = eh * 60 + em
        if e < s:
            e += 24 * 60
        return round((e - s) / 60.0, 2)
    except Exception:
        return 0.0


def shift_hours(durata: str) -> float:
    m = {
        "12 ore": 12,
        "16 ore": 16,
        "24 ore": 24,
        "tura de noapte": 12,
    }
    return float(m.get(durata, 0))


# ---------------- Auth ----------------

@api_router.post("/auth/login")
async def login(req: LoginRequest):
    if not re.fullmatch(r"\d{4}", req.pin):
        raise HTTPException(400, "PIN invalid")
    user = await db.volunteers.find_one({"pin": req.pin}, {"_id": 0})
    if not user:
        raise HTTPException(404, "PIN inexistent")
    if user.get("status") == "inactiv" or user.get("status") == "suspendat":
        raise HTTPException(403, f"Cont {user.get('status')}")
    return user


@api_router.get("/auth/me/{volunteer_id}")
async def me(volunteer_id: str):
    user = await db.volunteers.find_one({"id": volunteer_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "Utilizator inexistent")
    return user


# ---------------- Volunteers ----------------

@api_router.get("/volunteers")
async def list_volunteers():
    docs = await db.volunteers.find({}, {"_id": 0}).to_list(5000)
    return docs


@api_router.post("/volunteers")
async def create_volunteer(v: VolunteerCreate):
    exists = await db.volunteers.find_one({"telefon": v.telefon}, {"_id": 0})
    if exists:
        raise HTTPException(400, "Există deja un voluntar cu acest telefon")
    pin = await generate_unique_pin()
    doc = Volunteer(**v.model_dump(), pin=pin).model_dump()
    await db.volunteers.insert_one(doc)
    return clean(doc)


@api_router.put("/volunteers/{vid}")
async def update_volunteer(vid: str, upd: VolunteerUpdate):
    payload = {k: v for k, v in upd.model_dump().items() if v is not None}
    if "telefon" in payload and not re.fullmatch(r'07\d{8}', payload["telefon"]):
        raise HTTPException(400, "Telefon invalid")
    if "subunitate" in payload and payload["subunitate"] not in SUBUNITATI:
        raise HTTPException(400, "Subunitate invalidă")
    if not payload:
        raise HTTPException(400, "Nimic de actualizat")
    res = await db.volunteers.update_one({"id": vid}, {"$set": payload})
    if res.matched_count == 0:
        raise HTTPException(404, "Voluntar inexistent")
    doc = await db.volunteers.find_one({"id": vid}, {"_id": 0})
    return doc


@api_router.delete("/volunteers/{vid}")
async def delete_volunteer(vid: str):
    await db.volunteers.delete_one({"id": vid})
    await db.enrollments.delete_many({"volunteer_id": vid})
    await db.shifts.delete_many({"volunteer_id": vid})
    return {"ok": True}


class BulkDelete(BaseModel):
    ids: List[str]


@api_router.post("/volunteers/bulk-delete")
async def bulk_delete_volunteers(b: BulkDelete):
    await db.volunteers.delete_many({"id": {"$in": b.ids}})
    await db.enrollments.delete_many({"volunteer_id": {"$in": b.ids}})
    await db.shifts.delete_many({"volunteer_id": {"$in": b.ids}})
    return {"ok": True, "deleted": len(b.ids)}


# ---------------- Activities ----------------

@api_router.get("/activities")
async def list_activities():
    docs = await db.activities.find({}, {"_id": 0}).to_list(5000)
    # Attach enrolled volunteer ids
    for d in docs:
        enrolls = await db.enrollments.find({"activity_id": d["id"]}, {"_id": 0}).to_list(1000)
        d["volunteer_ids"] = [e["volunteer_id"] for e in enrolls]
    return docs


@api_router.post("/activities")
async def create_activity(a: ActivityCreate):
    vol_ids = a.volunteer_ids
    data = a.model_dump()
    data.pop("volunteer_ids", None)
    obj = Activity(**data).model_dump()
    await db.activities.insert_one(obj)
    for vid in vol_ids:
        e = Enrollment(volunteer_id=vid, activity_id=obj["id"]).model_dump()
        await db.enrollments.insert_one(e)
    # Notify all active volunteers about new activity
    await _create_notifications_for_all(
        "activity_new",
        f"Activitate nouă: {obj['titlu']}",
        f"{obj['data']} · {obj['locatie']} · {obj['ora_inceput']}-{obj['ora_sfarsit']}",
        obj["id"],
    )
    result = clean(obj)
    result["volunteer_ids"] = vol_ids
    return result


@api_router.put("/activities/{aid}")
async def update_activity(aid: str, upd: ActivityUpdate):
    existing = await db.activities.find_one({"id": aid}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Activitate inexistentă")

    prev_status = existing.get("status")
    payload = {k: v for k, v in upd.model_dump().items() if v is not None}
    vol_ids = payload.pop("volunteer_ids", None)

    if payload:
        await db.activities.update_one({"id": aid}, {"$set": payload})

    if vol_ids is not None:
        # replace enrollments
        await db.enrollments.delete_many({"activity_id": aid})
        for vid in vol_ids:
            e = Enrollment(volunteer_id=vid, activity_id=aid).model_dump()
            await db.enrollments.insert_one(e)

    new_status = payload.get("status", prev_status)
    # Auto add hours when transitioning to Finalizată
    if prev_status != "Finalizată" and new_status == "Finalizată":
        act = await db.activities.find_one({"id": aid}, {"_id": 0})
        hrs = hours_between(act["ora_inceput"], act["ora_sfarsit"])
        enrolls = await db.enrollments.find({"activity_id": aid}, {"_id": 0}).to_list(1000)
        for e in enrolls:
            await db.volunteers.update_one(
                {"id": e["volunteer_id"]},
                {"$inc": {"ore_cumulate": hrs}}
            )

    doc = await db.activities.find_one({"id": aid}, {"_id": 0})
    enrolls = await db.enrollments.find({"activity_id": aid}, {"_id": 0}).to_list(1000)
    doc["volunteer_ids"] = [e["volunteer_id"] for e in enrolls]
    return doc


@api_router.delete("/activities/{aid}")
async def delete_activity(aid: str):
    await db.activities.delete_one({"id": aid})
    await db.enrollments.delete_many({"activity_id": aid})
    return {"ok": True}


# ---------------- Enrollments ----------------

class EnrollmentCreate(BaseModel):
    volunteer_id: str
    activity_id: str


@api_router.post("/enrollments")
async def create_enrollment(e: EnrollmentCreate):
    exists = await db.enrollments.find_one(
        {"volunteer_id": e.volunteer_id, "activity_id": e.activity_id}, {"_id": 0}
    )
    if exists:
        raise HTTPException(400, "Voluntar deja înscris")
    obj = Enrollment(**e.model_dump()).model_dump()
    await db.enrollments.insert_one(obj)
    return clean(obj)


@api_router.get("/enrollments/by-volunteer/{vid}")
async def enrollments_by_volunteer(vid: str):
    enrolls = await db.enrollments.find({"volunteer_id": vid}, {"_id": 0}).to_list(5000)
    result = []
    for e in enrolls:
        act = await db.activities.find_one({"id": e["activity_id"]}, {"_id": 0})
        if act:
            result.append({**e, "activity": act})
    return result


# ---------------- Shifts ----------------

@api_router.post("/shifts")
async def create_shift(s: ShiftCreate):
    vol = await db.volunteers.find_one({"id": s.volunteer_id}, {"_id": 0})
    if not vol:
        raise HTTPException(404, "Voluntar inexistent")

    # Validations based on qualifications
    if s.tip_tura == "Autospecială de Stingere" and not vol.get("curs_stingere"):
        raise HTTPException(400, "Nu ai curs de stingere")
    if s.tip_tura == "Ambulanță SMURD B2 ca al treilea membru":
        if not (vol.get("modul_1") or vol.get("modul_14_saptamani")):
            raise HTTPException(400, "Necesită Modul I sau Modul 14 săptămâni")
    # 24 ore restricted
    if s.durata_tura == "24 ore" and s.tip_tura != "Ambulanță SMURD B2 ca al treilea membru":
        raise HTTPException(400, "Durata de 24 ore e permisă doar pentru al treilea membru")

    ore = shift_hours(s.durata_tura)
    obj = Shift(**s.model_dump(), ore_calculate=ore).model_dump()
    await db.shifts.insert_one(obj)
    return clean(obj)


@api_router.get("/shifts")
async def list_shifts(status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    docs = await db.shifts.find(query, {"_id": 0}).to_list(5000)
    for d in docs:
        vol = await db.volunteers.find_one({"id": d["volunteer_id"]}, {"_id": 0})
        d["volunteer"] = vol
    return docs


@api_router.get("/shifts/by-volunteer/{vid}")
async def shifts_by_volunteer(vid: str):
    docs = await db.shifts.find({"volunteer_id": vid}, {"_id": 0}).to_list(5000)
    return docs


@api_router.post("/shifts/{sid}/approve")
async def approve_shift(sid: str):
    shift = await db.shifts.find_one({"id": sid}, {"_id": 0})
    if not shift:
        raise HTTPException(404, "Tură inexistentă")
    if shift["status"] == "Confirmată":
        return shift
    await db.shifts.update_one({"id": sid}, {"$set": {"status": "Confirmată"}})
    await db.volunteers.update_one(
        {"id": shift["volunteer_id"]},
        {"$inc": {"ore_cumulate": shift["ore_calculate"]}}
    )
    # Notify volunteer
    n = Notification(
        volunteer_id=shift["volunteer_id"],
        type="shift_confirmed",
        title="Tură confirmată",
        body=f"{shift['tip_tura']} · {shift['data_tura']} · +{shift['ore_calculate']}h",
        ref_id=sid,
    ).model_dump()
    await db.notifications.insert_one(n)
    return await db.shifts.find_one({"id": sid}, {"_id": 0})


@api_router.post("/shifts/{sid}/reject")
async def reject_shift(sid: str):
    shift = await db.shifts.find_one({"id": sid}, {"_id": 0})
    if not shift:
        raise HTTPException(404, "Tură inexistentă")
    await db.shifts.update_one({"id": sid}, {"$set": {"status": "Respinsă"}})
    n = Notification(
        volunteer_id=shift["volunteer_id"],
        type="shift_rejected",
        title="Tură respinsă",
        body=f"{shift['tip_tura']} · {shift['data_tura']}",
        ref_id=sid,
    ).model_dump()
    await db.notifications.insert_one(n)
    return await db.shifts.find_one({"id": sid}, {"_id": 0})


# ---------------- Stats ----------------

@api_router.get("/stats/dashboard")
async def stats_dashboard():
    total_activi = await db.volunteers.count_documents({"status": "activ", "rol": "voluntar"})
    activities_final = await db.activities.count_documents({"status": "Finalizată"})
    vols = await db.volunteers.find({"rol": "voluntar"}, {"_id": 0}).to_list(5000)
    total_ore = sum(v.get("ore_cumulate", 0) for v in vols)
    medie = round(total_ore / len(vols), 2) if vols else 0

    # New in 30d
    from datetime import timedelta
    cutoff = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    new30 = await db.volunteers.count_documents({"created_at": {"$gte": cutoff}, "rol": "voluntar"})

    total_enrollments = await db.enrollments.count_documents({})
    max_possible = total_activi * max(1, activities_final)
    rata = round((total_enrollments / max_possible) * 100, 1) if max_possible else 0

    # Top volunteers
    top = sorted(vols, key=lambda x: x.get("ore_cumulate", 0), reverse=True)[:5]

    # Monthly chart - count activities per month (last 6 months)
    activities = await db.activities.find({}, {"_id": 0}).to_list(5000)
    monthly = {}
    for a in activities:
        try:
            m = a["data"][:7]  # YYYY-MM
            monthly[m] = monthly.get(m, 0) + 1
        except Exception:
            pass
    monthly_sorted = sorted(monthly.items())[-6:]

    return {
        "total_activi": total_activi,
        "total_ore": total_ore,
        "activitati_finalizate": activities_final,
        "medie_ore": medie,
        "voluntari_noi_30": new30,
        "rata_participare": rata,
        "top_voluntari": top,
        "chart_lunar": [{"label": k[5:], "value": v} for k, v in monthly_sorted],
    }


# ---------------- Meta ----------------

@api_router.get("/meta/subunitati")
async def get_subunitati():
    return SUBUNITATI


# ---------------- Announcements ----------------

async def _create_notifications_for_all(type_: str, title: str, body: str, ref_id: str):
    """Fan-out notifications to all active volunteers."""
    vols = await db.volunteers.find({"status": "activ"}, {"_id": 0}).to_list(5000)
    for v in vols:
        n = Notification(
            volunteer_id=v["id"], type=type_, title=title, body=body, ref_id=ref_id
        ).model_dump()
        await db.notifications.insert_one(n)


@api_router.get("/announcements")
async def list_announcements():
    docs = await db.announcements.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.post("/announcements")
async def create_announcement(a: AnnouncementCreate):
    creator = await db.volunteers.find_one({"id": a.created_by}, {"_id": 0})
    if not creator or creator.get("rol") != "admin":
        raise HTTPException(403, "Doar administratorii pot posta anunțuri")
    obj = Announcement(**a.model_dump()).model_dump()
    await db.announcements.insert_one(obj)
    await _create_notifications_for_all(
        "announcement", a.title, a.body[:120], obj["id"]
    )
    return clean(obj)


@api_router.delete("/announcements/{aid}")
async def delete_announcement(aid: str, by_id: str):
    creator = await db.volunteers.find_one({"id": by_id}, {"_id": 0})
    if not creator or creator.get("rol") != "admin":
        raise HTTPException(403, "Doar administratorii pot șterge")
    await db.announcements.delete_one({"id": aid})
    await db.notifications.delete_many({"ref_id": aid, "type": "announcement"})
    return {"ok": True}


# ---------------- Notifications ----------------

@api_router.get("/notifications/by-volunteer/{vid}")
async def notifications_by_volunteer(vid: str, unread_only: bool = False):
    query: dict = {"volunteer_id": vid}
    if unread_only:
        query["read"] = False
    docs = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/notifications/unread-count/{vid}")
async def unread_count(vid: str):
    n = await db.notifications.count_documents({"volunteer_id": vid, "read": False})
    return {"count": n}


@api_router.post("/notifications/{nid}/mark-read")
async def mark_read(nid: str):
    await db.notifications.update_one({"id": nid}, {"$set": {"read": True}})
    return {"ok": True}


@api_router.post("/notifications/mark-all-read/{vid}")
async def mark_all_read(vid: str):
    await db.notifications.update_many({"volunteer_id": vid, "read": False}, {"$set": {"read": True}})
    return {"ok": True}


# ---------------- QR Check-in ----------------

class CheckinRequest(BaseModel):
    volunteer_id: str
    code: str  # 6-digit code from QR


class ManualCheckinRequest(BaseModel):
    volunteer_id: str


@api_router.post("/activities/{aid}/checkin")
async def qr_checkin(aid: str, req: CheckinRequest):
    activity = await db.activities.find_one({"id": aid}, {"_id": 0})
    if not activity:
        raise HTTPException(404, "Activitate inexistentă")
    if activity.get("checkin_code") != req.code:
        raise HTTPException(400, "Cod QR invalid")
    enroll = await db.enrollments.find_one(
        {"activity_id": aid, "volunteer_id": req.volunteer_id}, {"_id": 0}
    )
    if not enroll:
        # Auto-enroll on check-in
        e = Enrollment(volunteer_id=req.volunteer_id, activity_id=aid).model_dump()
        e["checked_in"] = True
        e["checkin_at"] = datetime.now(timezone.utc).isoformat()
        e["checkin_method"] = "qr"
        await db.enrollments.insert_one(e)
        return {"ok": True, "auto_enrolled": True}
    if enroll.get("checked_in"):
        return {"ok": True, "already": True}
    await db.enrollments.update_one(
        {"id": enroll["id"]},
        {"$set": {
            "checked_in": True,
            "checkin_at": datetime.now(timezone.utc).isoformat(),
            "checkin_method": "qr",
        }}
    )
    return {"ok": True}


@api_router.post("/activities/{aid}/manual-checkin")
async def manual_checkin(aid: str, req: ManualCheckinRequest):
    enroll = await db.enrollments.find_one(
        {"activity_id": aid, "volunteer_id": req.volunteer_id}, {"_id": 0}
    )
    if not enroll:
        raise HTTPException(404, "Voluntarul nu este înscris")
    await db.enrollments.update_one(
        {"id": enroll["id"]},
        {"$set": {
            "checked_in": not enroll.get("checked_in", False),
            "checkin_at": datetime.now(timezone.utc).isoformat(),
            "checkin_method": "manual",
        }}
    )
    return {"ok": True}


@api_router.get("/activities/{aid}/checkins")
async def list_checkins(aid: str):
    enrolls = await db.enrollments.find({"activity_id": aid}, {"_id": 0}).to_list(1000)
    result = []
    for e in enrolls:
        vol = await db.volunteers.find_one({"id": e["volunteer_id"]}, {"_id": 0})
        if vol:
            result.append({
                "enrollment": e,
                "volunteer": vol,
            })
    return result


@api_router.get("/")
async def root():
    return {"app": "Evidența Voluntari ISU Argeș"}


# ---------------- Startup: seed admin ----------------

@app.on_event("startup")
async def seed_admin():
    existing = await db.volunteers.find_one({"pin": "1234"}, {"_id": 0})
    if not existing:
        admin = Volunteer(
            nume="Admin",
            prenume="ISU",
            telefon="0700000000",
            subunitate=SUBUNITATI[0],
            pin="1234",
            rol="admin",
            status="activ",
        ).model_dump()
        await db.volunteers.insert_one(admin)
        logging.info("Seeded admin PIN=1234")


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
