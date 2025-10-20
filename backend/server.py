from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from jose import JWTError, jwt
from datetime import datetime, timedelta, timezone
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
import shutil
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Security setup
SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-here")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Simple password hashing
def verify_password(plain_password, hashed_password):
    return hashlib.sha256(plain_password.encode()).hexdigest() == hashed_password

def get_password_hash(password):
    return hashlib.sha256(password.encode()).hexdigest()

security = HTTPBearer()

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create uploads directory
uploads_dir = Path("/app/uploads")
uploads_dir.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enhanced Models

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    full_name: str
    role: str  # project_manager, implementation_engineer, client
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    username: str
    email: str
    full_name: str
    password: str
    role: str

class UserUpdate(BaseModel):
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None

class PasswordChange(BaseModel):
    new_password: str

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Sub-Module Model with verification and remarks
class SubModule(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    status: str = "yet_to_start"  # yet_to_start, in_progress, pending, completed
    assigned_to: Optional[str] = None
    comments: List[dict] = []
    remarks: str = ""
    verification_status: str = "pending"  # pending, verified, rejected
    verified_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

# Enhanced Module Model with Sub-modules and progress tracking
class Module(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    sub_modules: List[SubModule] = []
    created_by: str
    progress_percentage: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ModuleCreate(BaseModel):
    name: str
    description: str
    sub_modules: Optional[List[dict]] = []

class SubModuleCreate(BaseModel):
    name: str
    description: str

# Comment Model
class Comment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    created_by: str
    created_by_name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommentCreate(BaseModel):
    text: str

# Enhanced Project Models with remarks and progress
class ProjectSubtask(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    status: str = "yet_to_start"  # yet_to_start, in_progress, pending, completed
    assigned_to: Optional[str] = None
    completed: bool = False
    comments: List[Comment] = []
    remarks: str = ""
    verification_status: str = "pending"  # pending, verified, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

class Project(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    client_id: str
    client_name: str = ""
    project_manager_id: str
    project_manager_name: str = ""
    status: str = "pending"  # pending, in_progress, completed
    modules: List[str] = []  # module IDs
    subtasks: List[ProjectSubtask] = []
    assigned_engineers: List[str] = []  # implementation engineer IDs
    assigned_engineer_names: List[str] = []
    comments: List[Comment] = []
    overall_progress: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    description: str
    client_id: str
    modules: List[str] = []
    assigned_engineers: List[str] = []

class StatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = ""

class TaskStatusUpdate(BaseModel):
    status: str
    remarks: str = ""

class VerificationUpdate(BaseModel):
    verification_status: str  # verified, rejected
    verification_remarks: str = ""

# File Models
class FileUpload(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_path: str
    file_type: str
    file_size: int
    uploaded_by: str
    project_id: Optional[str] = None
    module_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Authentication functions
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"username": username})
    if user is None:
        raise credentials_exception
    
    user_data_clean = {k: v for k, v in user.items() if k != "hashed_password"}
    return User(**user_data_clean)

# Authentication endpoints
@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already registered")
    
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    del user_dict["password"]
    user_dict["hashed_password"] = hashed_password
    
    user_obj = User(**user_dict)
    await db.users.insert_one(user_dict)
    
    return user_obj

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    if "hashed_password" not in user:
        raise HTTPException(status_code=500, detail="User account corrupted. Please contact administrator.")
    
    if not verify_password(user_data.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    user_data_clean = {k: v for k, v in user.items() if k != "hashed_password"}
    user_obj = User(**user_data_clean)
    
    return {"access_token": access_token, "token_type": "bearer", "user": user_obj}

# User management endpoints (Project Manager only)
@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    users = await db.users.find().to_list(1000)
    return [User(**{k: v for k, v in user.items() if k != "hashed_password"}) for user in users]

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    existing_user = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    del user_dict["password"]
    user_dict["hashed_password"] = hashed_password
    
    user_obj = User(**user_dict)
    await db.users.insert_one(user_dict)
    
    return user_obj

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: UserUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    update_data = {k: v for k, v in user_data.dict().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    await db.users.update_one({"id": user_id}, {"$set": update_data})
    updated_user = await db.users.find_one({"id": user_id})
    
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**{k: v for k, v in updated_user.items() if k != "hashed_password"})

@api_router.post("/users/{user_id}/change-password")
async def change_user_password(user_id: str, password_data: PasswordChange, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    hashed_password = get_password_hash(password_data.new_password)
    result = await db.users.update_one({"id": user_id}, {"$set": {"hashed_password": hashed_password}})
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "Password changed successfully"}

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User deleted successfully"}

@api_router.get("/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# Enhanced Module endpoints
@api_router.post("/modules", response_model=Module)
async def create_module(module_data: ModuleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    module_dict = module_data.dict()
    module_dict["created_by"] = current_user.id
    
    # Process sub-modules
    sub_modules = []
    for sub_module_data in module_data.sub_modules or []:
        sub_module = SubModule(**sub_module_data)
        sub_modules.append(sub_module.dict())
    
    module_dict["sub_modules"] = sub_modules
    module_obj = Module(**module_dict)
    
    await db.modules.insert_one(module_obj.dict())
    return module_obj

@api_router.get("/modules", response_model=List[Module])
async def get_modules(current_user: User = Depends(get_current_user)):
    modules = await db.modules.find().to_list(1000)
    return [Module(**module) for module in modules]

@api_router.put("/modules/{module_id}", response_model=Module)
async def update_module(module_id: str, module_data: ModuleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    update_data = module_data.dict()
    
    # Process sub-modules
    sub_modules = []
    for sub_module_data in module_data.sub_modules or []:
        if "id" not in sub_module_data:
            sub_module_data["id"] = str(uuid.uuid4())
        sub_module = SubModule(**sub_module_data)
        sub_modules.append(sub_module.dict())
    
    update_data["sub_modules"] = sub_modules
    
    await db.modules.update_one({"id": module_id}, {"$set": update_data})
    updated_module = await db.modules.find_one({"id": module_id})
    
    if not updated_module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    return Module(**updated_module)

@api_router.post("/modules/{module_id}/sub-modules", response_model=SubModule)
async def add_sub_module(module_id: str, sub_module_data: SubModuleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager", "implementation_engineer"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    sub_module = SubModule(**sub_module_data.dict())
    
    await db.modules.update_one(
        {"id": module_id},
        {"$push": {"sub_modules": sub_module.dict()}}
    )
    
    return sub_module

@api_router.put("/modules/{module_id}/sub-modules/{sub_module_id}/status")
async def update_sub_module_status(
    module_id: str, 
    sub_module_id: str, 
    status_update: TaskStatusUpdate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["implementation_engineer", "client"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    # Update sub-module status and remarks
    await db.modules.update_one(
        {"id": module_id, "sub_modules.id": sub_module_id},
        {"$set": {
            "sub_modules.$.status": status_update.status,
            "sub_modules.$.remarks": status_update.remarks,
            "sub_modules.$.updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Calculate module progress
    module = await db.modules.find_one({"id": module_id})
    if module and module.get("sub_modules"):
        sub_modules = module["sub_modules"]
        total = len(sub_modules)
        completed = sum(1 for sm in sub_modules if sm.get("status") == "completed")
        progress = (completed / total) * 100 if total > 0 else 0
        
        await db.modules.update_one(
            {"id": module_id},
            {"$set": {"progress_percentage": progress}}
        )
    
    # Check if module is completed and send notification
    if status_update.status == "completed":
        # TODO: Add email notification logic here
        pass
    
    return {"message": "Sub-module status updated successfully"}

@api_router.delete("/modules/{module_id}")
async def delete_module(module_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    result = await db.modules.delete_one({"id": module_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Module not found")
    
    return {"message": "Module deleted successfully"}

@api_router.put("/modules/{module_id}/sub-modules/{sub_module_id}/verify")
async def verify_sub_module(
    module_id: str, 
    sub_module_id: str, 
    verification_data: VerificationUpdate,
    current_user: User = Depends(get_current_user)
):
    """Client verifies a completed sub-module"""
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can verify modules")
    
    # Check if the module belongs to a project assigned to this client
    project = await db.projects.find_one({
        "client_id": current_user.id,
        "modules": module_id
    })
    
    if not project:
        raise HTTPException(status_code=403, detail="You don't have access to verify this module")
    
    # Update sub-module verification status
    await db.modules.update_one(
        {"id": module_id, "sub_modules.id": sub_module_id},
        {"$set": {
            "sub_modules.$.verification_status": verification_data.verification_status,
            "sub_modules.$.verified_by": current_user.id,
            "sub_modules.$.remarks": verification_data.verification_remarks,
            "sub_modules.$.updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # TODO: Send email notification to implementation engineer about verification status
    
    return {"message": f"Sub-module {verification_data.verification_status} successfully"}

@api_router.post("/modules/{module_id}/sub-modules/{sub_module_id}/comments")
async def add_sub_module_comment(
    module_id: str, 
    sub_module_id: str, 
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user)
):
    """Add a comment to a sub-module"""
    comment = Comment(
        text=comment_data.text,
        created_by=current_user.id,
        created_by_name=current_user.full_name
    )
    
    await db.modules.update_one(
        {"id": module_id, "sub_modules.id": sub_module_id},
        {"$push": {"sub_modules.$.comments": comment.dict()}}
    )
    
    return comment

# Enhanced Project endpoints
@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "project_manager":
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    # Get client name
    client = await db.users.find_one({"id": project_data.client_id})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Get engineer names
    engineer_names = []
    for eng_id in project_data.assigned_engineers:
        engineer = await db.users.find_one({"id": eng_id})
        if engineer:
            engineer_names.append(engineer["full_name"])
    
    project_dict = project_data.dict()
    project_dict["project_manager_id"] = current_user.id
    project_dict["project_manager_name"] = current_user.full_name
    project_dict["client_name"] = client["full_name"]
    project_dict["assigned_engineer_names"] = engineer_names
    project_dict["status"] = "pending"
    project_dict["overall_progress"] = 0.0
    project_obj = Project(**project_dict)
    
    await db.projects.insert_one(project_obj.dict())
    return project_obj

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: User = Depends(get_current_user)):
    if current_user.role == "client":
        projects = await db.projects.find({"client_id": current_user.id}).to_list(1000)
    elif current_user.role == "implementation_engineer":
        projects = await db.projects.find({"assigned_engineers": {"$in": [current_user.id]}}).to_list(1000)
    else:
        projects = await db.projects.find().to_list(1000)
    
    return [Project(**project) for project in projects]

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str, current_user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check access permissions
    if (current_user.role == "client" and project["client_id"] != current_user.id) or \
       (current_user.role == "implementation_engineer" and current_user.id not in project.get("assigned_engineers", [])):
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    return Project(**project)

@api_router.get("/projects/{project_id}/details")
async def get_project_details(project_id: str, current_user: User = Depends(get_current_user)):
    """Get detailed project information including modules and progress"""
    project = await db.projects.find_one({"id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check access permissions
    if (current_user.role == "client" and project["client_id"] != current_user.id) or \
       (current_user.role == "implementation_engineer" and current_user.id not in project.get("assigned_engineers", [])):
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    # Get modules with sub-modules
    module_details = []
    for module_id in project.get("modules", []):
        module = await db.modules.find_one({"id": module_id})
        if module:
            # Calculate module progress
            sub_modules = module.get("sub_modules", [])
            total_tasks = len(sub_modules)
            completed_tasks = sum(1 for sm in sub_modules if sm.get("status") == "completed")
            module_progress = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
            
            module_details.append({
                "id": module["id"],
                "name": module["name"],
                "description": module["description"],
                "progress": module_progress,
                "sub_modules": sub_modules
            })
    
    # Calculate overall progress
    total_tasks = sum(len(m["sub_modules"]) for m in module_details)
    completed_tasks = sum(
        sum(1 for sm in m["sub_modules"] if sm.get("status") == "completed")
        for m in module_details
    )
    overall_progress = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    # Update project progress
    await db.projects.update_one(
        {"id": project_id},
        {"$set": {"overall_progress": overall_progress}}
    )
    
    return {
        "project": Project(**project),
        "modules": module_details,
        "overall_progress": overall_progress,
        "manager_name": project.get("project_manager_name", "Not Assigned"),
        "engineer_names": project.get("assigned_engineer_names", [])
    }

@api_router.put("/projects/{project_id}/status")
async def update_project_status(project_id: str, status_update: StatusUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager", "implementation_engineer"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    await db.projects.update_one(
        {"id": project_id},
        {"$set": {"status": status_update.status}}
    )
    
    return {"message": "Project status updated"}

@api_router.post("/projects/{project_id}/subtasks")
async def add_subtask(project_id: str, subtask_name: str, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager", "implementation_engineer"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    subtask = ProjectSubtask(name=subtask_name)
    
    await db.projects.update_one(
        {"id": project_id},
        {"$push": {"subtasks": subtask.dict()}}
    )
    
    return {"message": "Subtask added successfully"}

@api_router.put("/projects/{project_id}/subtasks/{subtask_id}/status")
async def update_subtask_status(
    project_id: str, 
    subtask_id: str, 
    status_update: StatusUpdate,
    assigned_to: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    update_data = {"subtasks.$.status": status_update.status}
    if assigned_to:
        update_data["subtasks.$.assigned_to"] = assigned_to
    if status_update.status == "completed":
        update_data["subtasks.$.completed"] = True
    
    await db.projects.update_one(
        {"id": project_id, "subtasks.id": subtask_id},
        {"$set": update_data}
    )
    
    return {"message": "Subtask updated successfully"}

# Comment endpoints
@api_router.post("/projects/{project_id}/comments")
async def add_project_comment(project_id: str, comment_data: CommentCreate, current_user: User = Depends(get_current_user)):
    comment = Comment(
        text=comment_data.text,
        created_by=current_user.id,
        created_by_name=current_user.full_name
    )
    
    await db.projects.update_one(
        {"id": project_id},
        {"$push": {"comments": comment.dict()}}
    )
    
    return comment

@api_router.post("/projects/{project_id}/subtasks/{subtask_id}/comments")
async def add_subtask_comment(
    project_id: str, 
    subtask_id: str, 
    comment_data: CommentCreate, 
    current_user: User = Depends(get_current_user)
):
    comment = Comment(
        text=comment_data.text,
        created_by=current_user.id,
        created_by_name=current_user.full_name
    )
    
    await db.projects.update_one(
        {"id": project_id, "subtasks.id": subtask_id},
        {"$push": {"subtasks.$.comments": comment.dict()}}
    )
    
    return comment

# File upload endpoints
@api_router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    project_id: str = None,
    module_id: str = None,
    current_user: User = Depends(get_current_user)
):
    allowed_extensions = {".xlsx", ".xls", ".pdf", ".jpg", ".jpeg", ".png", ".docx", ".doc"}
    file_extension = Path(file.filename).suffix.lower()
    
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="File type not allowed. Supported: XLS, XLSX, PDF, JPG, PNG, DOCX, DOC")
    
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = uploads_dir / unique_filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    file_obj = FileUpload(
        filename=file.filename,
        file_path=str(file_path),
        file_type=file_extension,
        file_size=file_path.stat().st_size,
        uploaded_by=current_user.id,
        project_id=project_id,
        module_id=module_id
    )
    
    await db.files.insert_one(file_obj.dict())
    
    return {"message": "File uploaded successfully", "file_id": file_obj.id}

@api_router.get("/files/{project_id}")
async def get_project_files(project_id: str, current_user: User = Depends(get_current_user)):
    files = await db.files.find({"project_id": project_id}).to_list(1000)
    return [FileUpload(**file) for file in files]

@api_router.get("/files/module/{module_id}")
async def get_module_files(module_id: str, current_user: User = Depends(get_current_user)):
    """Get all files uploaded for a specific module"""
    files = await db.files.find({"module_id": module_id}).to_list(1000)
    return [FileUpload(**file) for file in files]

@api_router.get("/download/{file_id}")
async def download_file(file_id: str, current_user: User = Depends(get_current_user)):
    from fastapi.responses import FileResponse
    
    file_doc = await db.files.find_one({"id": file_id})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    
    file_path = Path(file_doc["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    return FileResponse(
        path=str(file_path),
        filename=file_doc["filename"],
        media_type='application/octet-stream'
    )

# Dashboard endpoints
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    if current_user.role == "client":
        projects = await db.projects.find({"client_id": current_user.id}).to_list(1000)
        total_projects = len(projects)
        completed_projects = sum(1 for p in projects if p.get("status") == "completed")
        in_progress_projects = sum(1 for p in projects if p.get("status") == "in_progress")
        pending_projects = sum(1 for p in projects if p.get("status") == "pending")
        
        # Get project details with manager and engineer info
        project_details = []
        for project in projects:
            # Get manager details
            manager = await db.users.find_one({"id": project.get("project_manager_id")})
            manager_name = manager.get("full_name", "Not Assigned") if manager else "Not Assigned"
            
            # Get engineer details
            engineer_names = []
            for eng_id in project.get("assigned_engineers", []):
                engineer = await db.users.find_one({"id": eng_id})
                if engineer:
                    engineer_names.append(engineer.get("full_name", "Unknown"))
            
            project_details.append({
                "id": project.get("id"),
                "name": project.get("name"),
                "status": project.get("status"),
                "progress": project.get("overall_progress", 0),
                "manager": manager_name,
                "engineers": engineer_names
            })
        
        return {
            "total_projects": total_projects,
            "completed_projects": completed_projects,
            "in_progress_projects": in_progress_projects,
            "pending_projects": pending_projects,
            "project_details": project_details,
            "role": "client"
        }
    elif current_user.role == "implementation_engineer":
        projects = await db.projects.find({"assigned_engineers": {"$in": [current_user.id]}}).to_list(1000)
        total_projects = len(projects)
        completed_projects = sum(1 for p in projects if p.get("status") == "completed")
        in_progress_projects = sum(1 for p in projects if p.get("status") == "in_progress")
        pending_projects = sum(1 for p in projects if p.get("status") == "pending")
        
        return {
            "total_projects": total_projects,
            "completed_projects": completed_projects,
            "in_progress_projects": in_progress_projects,
            "pending_projects": pending_projects,
            "role": "implementation_engineer"
        }
    else:
        # Project Manager
        projects = await db.projects.find().to_list(1000)
        total_projects = len(projects)
        completed_projects = sum(1 for p in projects if p.get("status") == "completed")
        pending_projects = sum(1 for p in projects if p.get("status") == "pending")
        
        total_users = await db.users.count_documents({})
        
        return {
            "total_projects": total_projects,
            "completed_projects": completed_projects,
            "pending_projects": pending_projects,
            "total_users": total_users,
            "role": current_user.role
        }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()