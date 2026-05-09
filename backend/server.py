"""EduNext ERP Implementation Tracker — backend."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, List, Any

from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request, Response, UploadFile, File, Form, Query
from fastapi.responses import Response as FastAPIResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

from auth_utils import (
    hash_password, verify_password, create_access_token, create_refresh_token,
    decode_token, extract_token, set_auth_cookies, clear_auth_cookies,
)
from storage_utils import init_storage, put_object, get_object, build_path
from seed_data import (
    STAGES_DEF, seed_users, seed_modules, seed_projects, seed_activities,
)

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")

# ---------- DB ----------
client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]

# ---------- App ----------
app = FastAPI(title="EduNext ERP Tracker")
api = APIRouter(prefix="/api")


# ============ Helpers ============
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def gen_id() -> str:
    return str(uuid.uuid4())


def public_user(user: dict) -> dict:
    """Strip password_hash and _id from user."""
    if not user:
        return None
    u = {k: v for k, v in user.items() if k not in ("_id", "password_hash")}
    return u


async def get_current_user(request: Request) -> dict:
    token = extract_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid token type")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if not user.get("active", True):
        raise HTTPException(status_code=403, detail="Account is inactive")
    user.pop("password_hash", None)
    return user


def require_roles(*roles):
    async def checker(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return checker


# ---------- Notifications helper ----------
async def notify(user_ids, *, type: str, title: str, message: str,
                 project_id: str | None = None, project_name: str | None = None,
                 actor_id: str | None = None, actor_name: str | None = None):
    """Insert per-user notifications. user_ids: list[str] (deduped, falsy filtered)."""
    user_ids = list({u for u in (user_ids or []) if u})
    if not user_ids:
        return
    docs = [{
        "id": gen_id(),
        "user_id": uid,
        "type": type,
        "title": title,
        "message": message,
        "project_id": project_id,
        "project_name": project_name,
        "actor_id": actor_id,
        "actor_name": actor_name,
        "created_at": now_iso(),
        "read_at": None,
    } for uid in user_ids]
    try:
        await db.notifications.insert_many(docs)
    except Exception as e:
        logger.warning(f"notify insert failed: {e}")


async def watchers_of_project(project: dict) -> list[str]:
    """Returns user ids who should be notified about a project event:
       consultant + all heads."""
    ids = []
    if project.get("consultant_id"):
        ids.append(project["consultant_id"])
    heads = await db.users.find({"role": "head", "active": True}, {"id": 1, "_id": 0}).to_list(50)
    ids.extend([h["id"] for h in heads])
    return ids



def sanitize_for_school(project: dict) -> dict:
    """Strip financial details for school stakeholders."""
    p = dict(project)
    p["contract_value"] = None
    p["expenses"] = []
    # Strip billing data from stages
    new_stages = []
    for s in p.get("stages", []):
        s = dict(s)
        if s["id"] == "billing_approval":
            s["data"] = {}  # hide PO, invoice, etc.
        if s["id"] == "expense_submission":
            s["data"] = {}
        new_stages.append(s)
    p["stages"] = new_stages
    # Hide financial_access flag visibility but keep stakeholders list
    return p


def can_view_project(user: dict, project: dict) -> bool:
    role = user["role"]
    if role in ("head", "billing", "sales"):
        return True
    if role == "consultant":
        return project.get("consultant_id") == user["id"]
    if role == "school":
        return user.get("school_project_id") == project.get("id")
    return False


# ============ Auth Endpoints ============
class LoginIn(BaseModel):
    email: EmailStr
    password: str


@api.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower().strip()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"

    # Brute force check
    attempts = await db.login_attempts.find_one({"identifier": identifier})
    if attempts and attempts.get("count", 0) >= 5:
        last = attempts.get("last_attempt")
        if last:
            last_dt = datetime.fromisoformat(last)
            if (datetime.now(timezone.utc) - last_dt).total_seconds() < 900:
                raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"last_attempt": now_iso()}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.get("active", True):
        raise HTTPException(status_code=403, detail="Account is inactive")

    await db.login_attempts.delete_one({"identifier": identifier})
    access = create_access_token(user["id"], user["email"])
    refresh = create_refresh_token(user["id"])
    set_auth_cookies(response, access, refresh)
    return public_user(user)


@api.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    clear_auth_cookies(response)
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ============ Users / Team management ============
class UserCreate(BaseModel):
    email: EmailStr
    name: str
    role: str  # sales | billing | head | consultant | school
    password: str = "edunext123"
    city: str = ""
    phone: str = ""
    initials: str = ""
    active: bool = True
    school_project_id: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    city: Optional[str] = None
    phone: Optional[str] = None
    initials: Optional[str] = None
    active: Optional[bool] = None
    password: Optional[str] = None
    school_project_id: Optional[str] = None


@api.get("/users")
async def list_users(user: dict = Depends(get_current_user), role: Optional[str] = None, active: Optional[bool] = None):
    query: dict = {}
    if role:
        query["role"] = role
    if active is not None:
        query["active"] = active
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(500)
    return users


@api.post("/users")
async def create_user(payload: UserCreate, _: dict = Depends(require_roles("head"))):
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    if payload.role not in ("sales", "billing", "head", "consultant", "school"):
        raise HTTPException(status_code=400, detail="Invalid role")
    initials = payload.initials or "".join(p[0] for p in payload.name.split()[:2]).upper()
    doc = {
        "id": gen_id(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name,
        "role": payload.role,
        "city": payload.city,
        "phone": payload.phone,
        "initials": initials,
        "active": payload.active,
        "school_project_id": payload.school_project_id,
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    return public_user(doc)


@api.patch("/users/{user_id}")
async def update_user(user_id: str, payload: UserUpdate, _: dict = Depends(require_roles("head"))):
    target = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    update = {}
    for k, v in payload.model_dump(exclude_none=True).items():
        if k == "password":
            update["password_hash"] = hash_password(v)
        else:
            update[k] = v
    if update:
        await db.users.update_one({"id": user_id}, {"$set": update})
    fresh = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return fresh


# ============ Modules master ============
class SubModuleIn(BaseModel):
    name: str


class ModuleCreate(BaseModel):
    name: str
    description: str = ""
    sub_modules: List[SubModuleIn] = []
    active: bool = True


class ModuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    sub_modules: Optional[List[SubModuleIn]] = None
    active: Optional[bool] = None


@api.get("/modules")
async def list_modules(user: dict = Depends(get_current_user)):
    return await db.modules.find({}, {"_id": 0}).to_list(500)


@api.post("/modules")
async def create_module(payload: ModuleCreate, _: dict = Depends(require_roles("head"))):
    if await db.modules.find_one({"name": payload.name}):
        raise HTTPException(status_code=400, detail="Module exists")
    doc = {
        "id": gen_id(),
        "name": payload.name,
        "description": payload.description,
        "sub_modules": [s.model_dump() for s in payload.sub_modules],
        "active": payload.active,
        "created_at": now_iso(),
    }
    await db.modules.insert_one(doc)
    return {**doc, "_id": None} | {"_id": None}


@api.patch("/modules/{module_id}")
async def update_module(module_id: str, payload: ModuleUpdate, _: dict = Depends(require_roles("head"))):
    update = {}
    for k, v in payload.model_dump(exclude_none=True).items():
        if k == "sub_modules":
            update[k] = [s if isinstance(s, dict) else s.model_dump() for s in v]
        else:
            update[k] = v
    if update:
        await db.modules.update_one({"id": module_id}, {"$set": update})
    fresh = await db.modules.find_one({"id": module_id}, {"_id": 0})
    if not fresh:
        raise HTTPException(status_code=404, detail="Module not found")
    return fresh


@api.delete("/modules/{module_id}")
async def delete_module(module_id: str, _: dict = Depends(require_roles("head"))):
    await db.modules.update_one({"id": module_id}, {"$set": {"active": False}})
    return {"ok": True}


# ============ Projects ============
class StakeholderIn(BaseModel):
    name: str
    role: str = ""
    email: str = ""
    phone: str = ""
    primary: bool = False
    financial_access: bool = False


class ProjectCreate(BaseModel):
    school_name: str
    city: str = ""
    contract_value: float = 0
    go_live_date: str
    notes: str = ""
    priority: str = "medium"
    stakeholders: List[StakeholderIn] = []
    module_ids: List[str] = []  # selected from masters


def build_initial_stages(payload: ProjectCreate, created_by_name: str):
    stages = []
    for i, sd in enumerate(STAGES_DEF):
        if i == 0:
            status = "completed"
            data = {"contract_value": payload.contract_value, "notes": payload.notes}
        elif i == 1:
            status = "in_progress"
            data = {}
        else:
            status = "not_started"
            data = {}
        stages.append({
            "id": sd["id"],
            "name": sd["name"],
            "status": status,
            "started_at": now_iso() if status != "not_started" else None,
            "completed_at": now_iso() if status == "completed" else None,
            "completed_by": created_by_name if status == "completed" else None,
            "data": data,
        })
    return stages


@api.get("/projects")
async def list_projects(user: dict = Depends(get_current_user)):
    query: dict = {}
    if user["role"] == "consultant":
        query["consultant_id"] = user["id"]
    elif user["role"] == "school":
        query["id"] = user.get("school_project_id") or "__none__"
    projects = await db.projects.find(query, {"_id": 0}).to_list(500)
    if user["role"] == "school":
        projects = [sanitize_for_school(p) for p in projects]
    return projects


@api.get("/projects/{project_id}")
async def get_project(project_id: str, user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not can_view_project(user, project):
        raise HTTPException(status_code=403, detail="Forbidden")
    if user["role"] == "school":
        project = sanitize_for_school(project)
    return project


@api.post("/projects")
async def create_project(payload: ProjectCreate, user: dict = Depends(require_roles("sales", "head"))):
    if not payload.school_name.strip():
        raise HTTPException(status_code=400, detail="School name is required")
    if not payload.go_live_date:
        raise HTTPException(status_code=400, detail="Go-live date is required")
    if not payload.stakeholders:
        raise HTTPException(status_code=400, detail="At least one stakeholder is required")

    # Resolve module objects (batched)
    modules_doc = []
    if payload.module_ids:
        masters = await db.modules.find({"id": {"$in": payload.module_ids}}, {"_id": 0}).to_list(200)
        # preserve the order chosen by the user
        by_id = {m["id"]: m for m in masters}
        for mid in payload.module_ids:
            m = by_id.get(mid)
            if not m:
                continue
            modules_doc.append({
                "module_id": m["id"],
                "module_name": m["name"],
                "start_date": None,
                "end_date": None,
                "sub_modules": [{"name": s["name"], "start_date": None, "end_date": None, "status": "not_started"}
                                for s in m.get("sub_modules", [])],
            })

    project = {
        "id": gen_id(),
        "school_name": payload.school_name.strip(),
        "city": payload.city.strip(),
        "contract_value": payload.contract_value,
        "go_live_date": payload.go_live_date,
        "notes": payload.notes,
        "priority": payload.priority if payload.priority in ("high", "medium", "low") else "medium",
        "consultant_id": None,
        "stakeholders": [{"id": gen_id(), **s.model_dump()} for s in payload.stakeholders],
        "modules": modules_doc,
        "stages": build_initial_stages(payload, user["name"]),
        "comments": [],
        "expenses": [],
        "data_collection": [],
        "documents": [],
        "created_by": user["id"],
        "created_by_name": user["name"],
        "created_at": now_iso(),
    }
    await db.projects.insert_one(project)
    project.pop("_id", None)

    await db.activity.insert_one({
        "id": gen_id(),
        "message": f"{user['name']} created new project: {project['school_name']}",
        "actor": user["name"],
        "created_at": now_iso(),
    })
    return project


class ProjectPatch(BaseModel):
    school_name: Optional[str] = None
    city: Optional[str] = None
    contract_value: Optional[float] = None
    go_live_date: Optional[str] = None
    notes: Optional[str] = None
    priority: Optional[str] = None
    consultant_id: Optional[str] = None
    stakeholders: Optional[List[dict]] = None
    modules: Optional[List[dict]] = None


@api.patch("/projects/{project_id}")
async def update_project(project_id: str, payload: ProjectPatch, user: dict = Depends(get_current_user)):
    if user["role"] == "school":
        raise HTTPException(status_code=403, detail="School users cannot edit")
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    update = payload.model_dump(exclude_none=True)
    # consultant_id changes must go through /assign endpoint (which logs activity & updates stages)
    update.pop("consultant_id", None)
    if update:
        await db.projects.update_one({"id": project_id}, {"$set": update})
    fresh = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return fresh


# ---- Assignment / re-assignment ----
class AssignIn(BaseModel):
    consultant_id: str
    priority: str = "medium"


@api.post("/projects/{project_id}/assign")
async def assign_consultant(project_id: str, payload: AssignIn, user: dict = Depends(require_roles("head"))):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    consultant = await db.users.find_one({"id": payload.consultant_id, "role": "consultant"}, {"_id": 0, "password_hash": 0})
    if not consultant:
        raise HTTPException(status_code=404, detail="Consultant not found")
    is_reassignment = bool(project.get("consultant_id"))

    # Mark assignment stage complete (if not already)
    new_stages = []
    for s in project["stages"]:
        if s["id"] == "assignment":
            s = {**s, "status": "completed", "completed_at": now_iso(),
                 "completed_by": user["name"],
                 "data": {**s.get("data", {}), "assigned_by": user["name"],
                          "consultant_id": payload.consultant_id, "priority": payload.priority}}
        elif s["id"] == "project_planning" and s["status"] == "not_started":
            s = {**s, "status": "in_progress", "started_at": now_iso()}
        new_stages.append(s)

    await db.projects.update_one(
        {"id": project_id},
        {"$set": {"consultant_id": payload.consultant_id, "priority": payload.priority, "stages": new_stages}},
    )
    msg = (f"{user['name']} {'reassigned' if is_reassignment else 'assigned'} "
           f"{project['school_name']} to {consultant['name']}")
    await db.activity.insert_one({"id": gen_id(), "message": msg, "actor": user["name"], "created_at": now_iso()})

    # Notify the (newly) assigned consultant
    await notify(
        [payload.consultant_id],
        type="assignment",
        title=("Project re-assigned to you" if is_reassignment else "New project assigned"),
        message=f"{user['name']} {'re-assigned' if is_reassignment else 'assigned'} {project['school_name']} ({payload.priority} priority)",
        project_id=project_id, project_name=project["school_name"],
        actor_id=user["id"], actor_name=user["name"],
    )

    fresh = await db.projects.find_one({"id": project_id}, {"_id": 0})
    return fresh


# ---- Stage updates ----
class StageDataPatch(BaseModel):
    data: dict = {}


@api.patch("/projects/{project_id}/stages/{stage_id}")
async def patch_stage_data(project_id: str, stage_id: str, payload: StageDataPatch, user: dict = Depends(get_current_user)):
    if user["role"] == "school":
        raise HTTPException(status_code=403, detail="School users cannot edit")
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    stages = []
    found = False
    for s in project["stages"]:
        if s["id"] == stage_id:
            s = {**s, "data": {**s.get("data", {}), **payload.data}}
            found = True
        stages.append(s)
    if not found:
        raise HTTPException(status_code=404, detail="Stage not found")
    await db.projects.update_one({"id": project_id}, {"$set": {"stages": stages}})
    return await db.projects.find_one({"id": project_id}, {"_id": 0})


@api.post("/projects/{project_id}/stages/{stage_id}/complete")
async def complete_stage(project_id: str, stage_id: str, user: dict = Depends(get_current_user)):
    if user["role"] in ("school",):
        raise HTTPException(status_code=403, detail="Forbidden")
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    stages = list(project["stages"])
    idx = next((i for i, s in enumerate(stages) if s["id"] == stage_id), -1)
    if idx < 0:
        raise HTTPException(status_code=404, detail="Stage not found")
    stages[idx] = {**stages[idx], "status": "completed", "completed_at": now_iso(), "completed_by": user["name"]}
    if idx + 1 < len(stages) and stages[idx + 1]["status"] == "not_started":
        stages[idx + 1] = {**stages[idx + 1], "status": "in_progress", "started_at": now_iso()}
    await db.projects.update_one({"id": project_id}, {"$set": {"stages": stages}})
    await db.activity.insert_one({
        "id": gen_id(),
        "message": f"{user['name']} marked \"{stages[idx]['name']}\" complete on {project['school_name']}",
        "actor": user["name"], "created_at": now_iso(),
    })

    # Notify watchers (heads + consultant), skip the actor
    ids = await watchers_of_project(project)
    ids = [i for i in ids if i != user["id"]]
    await notify(
        ids, type="stage_completed",
        title=f"Stage completed: {stages[idx]['name']}",
        message=f"{user['name']} marked \"{stages[idx]['name']}\" complete on {project['school_name']}",
        project_id=project_id, project_name=project["school_name"],
        actor_id=user["id"], actor_name=user["name"],
    )

    return await db.projects.find_one({"id": project_id}, {"_id": 0})


@api.post("/projects/{project_id}/stages/{stage_id}/block")
async def toggle_block(project_id: str, stage_id: str, user: dict = Depends(get_current_user)):
    if user["role"] == "school":
        raise HTTPException(status_code=403, detail="Forbidden")
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    stages = []
    blocked_now = False
    stage_name = None
    for s in project["stages"]:
        if s["id"] == stage_id:
            new_status = "in_progress" if s["status"] == "blocked" else "blocked"
            blocked_now = new_status == "blocked"
            stage_name = s["name"]
            s = {**s, "status": new_status}
        stages.append(s)
    await db.projects.update_one({"id": project_id}, {"$set": {"stages": stages}})

    # Notify on block (not on unblock)
    if blocked_now and stage_name:
        ids = await watchers_of_project(project)
        ids = [i for i in ids if i != user["id"]]
        await notify(
            ids, type="stage_blocked",
            title=f"Stage blocked: {stage_name}",
            message=f"{user['name']} flagged \"{stage_name}\" as blocked on {project['school_name']}",
            project_id=project_id, project_name=project["school_name"],
            actor_id=user["id"], actor_name=user["name"],
        )

    return await db.projects.find_one({"id": project_id}, {"_id": 0})


# ---- Comments ----
class CommentIn(BaseModel):
    text: str


@api.post("/projects/{project_id}/comments")
async def add_comment(project_id: str, payload: CommentIn, user: dict = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not can_view_project(user, project):
        raise HTTPException(status_code=403, detail="Forbidden")
    comment = {
        "id": gen_id(),
        "author": user["name"],
        "role": user["role"],
        "text": payload.text,
        "created_at": now_iso(),
    }
    await db.projects.update_one({"id": project_id}, {"$push": {"comments": comment}})

    # Notify watchers + (if school commented) include heads; skip actor
    ids = await watchers_of_project(project)
    ids = [i for i in ids if i != user["id"]]
    await notify(
        ids, type="comment",
        title=f"New note · {project['school_name']}",
        message=f"{user['name']}: {payload.text[:120]}",
        project_id=project_id, project_name=project["school_name"],
        actor_id=user["id"], actor_name=user["name"],
    )
    return comment


# ---- Expenses ----
class ExpenseIn(BaseModel):
    stage_id: str = "onsite_execution"
    category: str
    amount: float
    date: str
    bill_ref: str = ""
    notes: str = ""


@api.post("/projects/{project_id}/expenses")
async def add_expense(project_id: str, payload: ExpenseIn, user: dict = Depends(require_roles("consultant", "head"))):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    expense = {
        "id": gen_id(),
        "stage_id": payload.stage_id,
        "category": payload.category,
        "amount": payload.amount,
        "date": payload.date,
        "bill_ref": payload.bill_ref,
        "status": "Pending",
        "submitted_by": user["id"],
        "submitted_by_name": user["name"],
        "notes": payload.notes,
    }
    await db.projects.update_one({"id": project_id}, {"$push": {"expenses": expense}})
    return expense


class ExpenseStatusIn(BaseModel):
    status: str  # Pending|Approved|Rejected|Reimbursed


@api.patch("/projects/{project_id}/expenses/{expense_id}")
async def update_expense_status(project_id: str, expense_id: str, payload: ExpenseStatusIn,
                                _: dict = Depends(require_roles("head"))):
    if payload.status not in ("Pending", "Approved", "Rejected", "Reimbursed"):
        raise HTTPException(status_code=400, detail="Invalid status")
    res = await db.projects.update_one(
        {"id": project_id, "expenses.id": expense_id},
        {"$set": {"expenses.$.status": payload.status}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")

    # Notify the submitter of the new status
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    expense = next((e for e in (project.get("expenses") or []) if e["id"] == expense_id), None)
    if expense and expense.get("submitted_by") and expense["submitted_by"] != _["id"]:
        await notify(
            [expense["submitted_by"]],
            type="expense_status",
            title=f"Expense {payload.status.lower()} · {project['school_name']}",
            message=f"Your {expense.get('category','—')} expense of ₹{expense.get('amount',0):,.0f} was {payload.status.lower()}",
            project_id=project_id, project_name=project["school_name"],
            actor_id=_["id"], actor_name=_["name"],
        )
    return {"ok": True, "status": payload.status}


# ---- Activity ----
@api.get("/activity")
async def list_activity(user: dict = Depends(get_current_user), limit: int = 20):
    items = await db.activity.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return items


# ---- Files: Module-wise Data Collection ----
@api.post("/projects/{project_id}/files")
async def upload_file(
    project_id: str,
    file: UploadFile = File(...),
    module_id: str = Form(...),
    item_name: str = Form(""),
    user: dict = Depends(get_current_user),
):
    if user["role"] == "billing":
        raise HTTPException(status_code=403, detail="Forbidden")
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not can_view_project(user, project):
        raise HTTPException(status_code=403, detail="Forbidden")

    raw = await file.read()
    if len(raw) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 50 MB)")
    storage_path = build_path(project_id, file.filename or "file.bin")
    try:
        result = put_object(storage_path, raw, file.content_type or "application/octet-stream")
    except Exception as e:
        logger.exception("upload failed")
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")

    doc = {
        "id": gen_id(),
        "project_id": project_id,
        "module_id": module_id,
        "item_name": item_name,
        "original_filename": file.filename,
        "content_type": file.content_type or "application/octet-stream",
        "size": result.get("size", len(raw)),
        "storage_path": result["path"],
        "uploaded_by": user["id"],
        "uploaded_by_name": user["name"],
        "uploaded_by_role": user["role"],
        "uploaded_at": now_iso(),
        "validation_status": "pending",  # pending | valid | rejected
        "validation_notes": "",
        "validated_by": None,
        "validated_at": None,
        "is_deleted": False,
    }
    await db.files.insert_one(doc)
    doc.pop("_id", None)

    await db.activity.insert_one({
        "id": gen_id(),
        "message": f"{user['name']} uploaded {file.filename} for {project['school_name']}",
        "actor": user["name"], "created_at": now_iso(),
    })

    # Notify watchers (consultant + heads), skip the uploader
    ids = await watchers_of_project(project)
    ids = [i for i in ids if i != user["id"]]
    title_prefix = "New file from school" if user["role"] == "school" else "New file uploaded"
    await notify(
        ids, type="file_uploaded",
        title=f"{title_prefix} · {project['school_name']}",
        message=f"{user['name']} uploaded \"{file.filename}\"",
        project_id=project_id, project_name=project["school_name"],
        actor_id=user["id"], actor_name=user["name"],
    )

    return doc


@api.get("/projects/{project_id}/files")
async def list_files(project_id: str, user: dict = Depends(get_current_user), module_id: Optional[str] = None):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not can_view_project(user, project):
        raise HTTPException(status_code=403, detail="Forbidden")
    query = {"project_id": project_id, "is_deleted": False}
    if module_id:
        query["module_id"] = module_id
    files = await db.files.find(query, {"_id": 0}).sort("uploaded_at", -1).to_list(500)
    return files


@api.get("/files/{file_id}/download")
async def download_file(file_id: str, request: Request, auth: Optional[str] = Query(None)):
    # Allow ?auth=token for direct download links (img/anchor tags)
    if auth and not extract_token(request):
        # Manually validate query token
        payload = decode_token(auth)
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Unauthenticated")
    else:
        user = await get_current_user(request)
    rec = await db.files.find_one({"id": file_id, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    project = await db.projects.find_one({"id": rec["project_id"]}, {"_id": 0})
    if not project or not can_view_project(user, project):
        raise HTTPException(status_code=403, detail="Forbidden")
    try:
        data, _ct = get_object(rec["storage_path"])
    except Exception as e:
        logger.exception("download failed")
        raise HTTPException(status_code=500, detail=f"Download failed: {e}")
    return FastAPIResponse(
        content=data,
        media_type=rec.get("content_type", "application/octet-stream"),
        headers={"Content-Disposition": f'attachment; filename="{rec["original_filename"]}"'},
    )


class FileValidationIn(BaseModel):
    validation_status: str  # valid | rejected | pending
    validation_notes: str = ""


@api.patch("/files/{file_id}/validate")
async def validate_file(file_id: str, payload: FileValidationIn, user: dict = Depends(require_roles("consultant", "head"))):
    if payload.validation_status not in ("valid", "rejected", "pending"):
        raise HTTPException(status_code=400, detail="Invalid status")
    rec = await db.files.find_one({"id": file_id, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    await db.files.update_one(
        {"id": file_id},
        {"$set": {
            "validation_status": payload.validation_status,
            "validation_notes": payload.validation_notes,
            "validated_by": user["id"],
            "validated_by_name": user["name"],
            "validated_at": now_iso(),
        }},
    )

    # Notify the original uploader (skip if validating own upload)
    if rec.get("uploaded_by") and rec["uploaded_by"] != user["id"]:
        project = await db.projects.find_one({"id": rec["project_id"]}, {"_id": 0})
        verb = {"valid": "approved", "rejected": "rejected", "pending": "set to pending"}[payload.validation_status]
        await notify(
            [rec["uploaded_by"]],
            type="file_validated",
            title=f"File {verb} · {project['school_name'] if project else ''}",
            message=f"{user['name']} {verb} \"{rec['original_filename']}\"" + (f" — {payload.validation_notes}" if payload.validation_notes else ""),
            project_id=rec["project_id"],
            project_name=project["school_name"] if project else None,
            actor_id=user["id"], actor_name=user["name"],
        )

    return await db.files.find_one({"id": file_id}, {"_id": 0})


@api.delete("/files/{file_id}")
async def delete_file(file_id: str, user: dict = Depends(get_current_user)):
    rec = await db.files.find_one({"id": file_id, "is_deleted": False}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=404, detail="File not found")
    # head can delete any; otherwise only the uploader can delete
    if user["role"] != "head" and rec["uploaded_by"] != user["id"]:
        raise HTTPException(status_code=403, detail="Only the uploader or Implementation Head can delete")
    await db.files.update_one({"id": file_id}, {"$set": {"is_deleted": True}})
    return {"ok": True}


# ============ Notifications ============
@api.get("/notifications")
async def list_notifications(user: dict = Depends(get_current_user),
                              limit: int = 30, unread_only: bool = False):
    query = {"user_id": user["id"]}
    if unread_only:
        query["read_at"] = None
    items = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return items


@api.get("/notifications/unread-count")
async def unread_count(user: dict = Depends(get_current_user)):
    n = await db.notifications.count_documents({"user_id": user["id"], "read_at": None})
    return {"count": n}


@api.post("/notifications/{notification_id}/read")
async def mark_read(notification_id: str, user: dict = Depends(get_current_user)):
    res = await db.notifications.update_one(
        {"id": notification_id, "user_id": user["id"]},
        {"$set": {"read_at": now_iso()}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}


@api.post("/notifications/read-all")
async def mark_all_read(user: dict = Depends(get_current_user)):
    res = await db.notifications.update_many(
        {"user_id": user["id"], "read_at": None},
        {"$set": {"read_at": now_iso()}},
    )
    return {"ok": True, "updated": res.modified_count}


# ============ Seeding ============
async def seed_database():
    """Seed only if collections empty."""
    user_count = await db.users.count_documents({})
    if user_count > 0:
        logger.info(f"DB already seeded ({user_count} users) — skipping")
        return

    logger.info("Seeding database…")
    # Users
    user_docs = []
    user_lookup = {}
    seed_user_data = seed_users()
    for u in seed_user_data:
        spsname = u.pop("school_project_school_name", None)
        doc = {
            "id": gen_id(),
            "email": u["email"].lower(),
            "password_hash": hash_password(u["password"]),
            "name": u["name"],
            "role": u["role"],
            "city": u["city"],
            "phone": u["phone"],
            "initials": u["initials"],
            "active": u["active"],
            "school_project_id": None,
            "_link_school_school_name": spsname,
            "created_at": now_iso(),
        }
        user_docs.append(doc)
        user_lookup[u["email"]] = doc
    await db.users.insert_many([{k: v for k, v in d.items() if k != "_link_school_school_name"} for d in user_docs])

    # Modules
    module_docs = []
    module_lookup = {}
    for m in seed_modules():
        doc = {
            "id": gen_id(),
            "name": m["name"],
            "description": m["description"],
            "sub_modules": m["sub_modules"],
            "active": m["active"],
            "created_at": now_iso(),
        }
        module_docs.append(doc)
        module_lookup[m["name"]] = doc
    await db.modules.insert_many(module_docs)

    # Projects
    projects = seed_projects(user_lookup, module_lookup)
    project_docs = []
    for p in projects:
        p["id"] = gen_id()
        p["data_collection"] = []
        p["documents"] = []
        project_docs.append(p)
    await db.projects.insert_many(project_docs)

    # Link school stakeholders to projects
    for d in user_docs:
        link = d.get("_link_school_school_name")
        if link:
            proj = next((p for p in project_docs if p["school_name"] == link), None)
            if proj:
                await db.users.update_one({"id": d["id"]}, {"$set": {"school_project_id": proj["id"]}})

    # Activity
    await db.activity.insert_many(seed_activities(project_docs))
    logger.info(f"Seeded {len(user_docs)} users, {len(module_docs)} modules, {len(project_docs)} projects")


# ============ Startup ============
@app.on_event("startup")
async def on_startup():
    init_storage()
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("role")
        await db.projects.create_index("consultant_id")
        await db.files.create_index([("project_id", 1), ("module_id", 1)])
        await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
        await db.notifications.create_index([("user_id", 1), ("read_at", 1)])
    except Exception as e:
        logger.warning(f"Index creation warning: {e}")
    await seed_database()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


# ============ Health ============
@api.get("/")
async def root():
    return {"service": "EduNext ERP Tracker", "status": "ok"}


# ============ Mount ============
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
