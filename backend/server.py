from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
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

# Simple password hashing (avoiding bcrypt issues)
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

# User Models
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

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Module Models
class Module(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ModuleCreate(BaseModel):
    name: str
    description: str

# Project Models
class ProjectSubtask(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    status: str  # data_migration, setup, verification, training, live
    assigned_to: Optional[str] = None
    completed: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Project(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    client_id: str
    project_manager_id: str
    status: str  # implemented, in_progress, on_hold, yet_to_allocate
    modules: List[str] = []  # module IDs
    subtasks: List[ProjectSubtask] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProjectCreate(BaseModel):
    name: str
    description: str
    client_id: str
    modules: List[str] = []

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
def verify_password(plain_password, hashed_password):
    # Truncate password to 72 bytes for bcrypt compatibility
    truncated_password = plain_password.encode('utf-8')[:72].decode('utf-8', errors='ignore')
    try:
        return pwd_context.verify(truncated_password, hashed_password)
    except Exception as e:
        logger.error(f"Password verification error: {e}")
        return False

def get_password_hash(password):
    # Truncate password to 72 bytes for bcrypt compatibility
    truncated_password = password.encode('utf-8')[:72].decode('utf-8', errors='ignore')
    try:
        return pwd_context.hash(truncated_password)
    except Exception as e:
        logger.error(f"Password hashing error: {e}")
        # Fallback to SHA-256 if bcrypt fails
        import hashlib
        return hashlib.sha256(truncated_password.encode()).hexdigest()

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
    
    # Create user object without hashed_password
    user_data_clean = {k: v for k, v in user.items() if k != "hashed_password"}
    return User(**user_data_clean)

# Authentication endpoints
@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already registered")
    
    # Create user with hashed password
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    del user_dict["password"]  # Remove plain password
    user_dict["hashed_password"] = hashed_password
    
    # Create user object for response (without hashed_password)
    user_obj = User(**user_dict)
    
    # Insert user with hashed password to database
    await db.users.insert_one(user_dict)
    
    return user_obj

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    # Find user in database
    user = await db.users.find_one({"username": user_data.username})
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    # Check if hashed_password exists in user document
    if "hashed_password" not in user:
        raise HTTPException(status_code=500, detail="User account corrupted. Please contact administrator.")
    
    # Verify password (handle both bcrypt and SHA-256 fallback)
    if not verify_password(user_data.password, user["hashed_password"]):
        # Try SHA-256 fallback for compatibility
        import hashlib
        sha256_hash = hashlib.sha256(user_data.password.encode()).hexdigest()
        if user["hashed_password"] != sha256_hash:
            raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    # Create JWT token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    # Create user object for response (without hashed_password)
    user_data_clean = {k: v for k, v in user.items() if k != "hashed_password"}
    user_obj = User(**user_data_clean)
    
    return {"access_token": access_token, "token_type": "bearer", "user": user_obj}

# User endpoints
@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    users = await db.users.find().to_list(1000)
    return [User(**user) for user in users]

@api_router.get("/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# Module endpoints
@api_router.post("/modules", response_model=Module)
async def create_module(module_data: ModuleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    module_dict = module_data.dict()
    module_dict["created_by"] = current_user.id
    module_obj = Module(**module_dict)
    
    await db.modules.insert_one(module_obj.dict())
    return module_obj

@api_router.get("/modules", response_model=List[Module])
async def get_modules(current_user: User = Depends(get_current_user)):
    modules = await db.modules.find().to_list(1000)
    return [Module(**module) for module in modules]

@api_router.put("/modules/{module_id}", response_model=Module)
async def update_module(module_id: str, module_data: ModuleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    await db.modules.update_one(
        {"id": module_id}, 
        {"$set": module_data.dict()}
    )
    
    updated_module = await db.modules.find_one({"id": module_id})
    if not updated_module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    return Module(**updated_module)

@api_router.delete("/modules/{module_id}")
async def delete_module(module_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    result = await db.modules.delete_one({"id": module_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Module not found")
    
    return {"message": "Module deleted successfully"}

# Project endpoints
@api_router.post("/projects", response_model=Project)
async def create_project(project_data: ProjectCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    project_dict = project_data.dict()
    project_dict["project_manager_id"] = current_user.id
    project_dict["status"] = "yet_to_allocate"
    project_obj = Project(**project_dict)
    
    await db.projects.insert_one(project_obj.dict())
    return project_obj

@api_router.get("/projects", response_model=List[Project])
async def get_projects(current_user: User = Depends(get_current_user)):
    if current_user.role == "client":
        projects = await db.projects.find({"client_id": current_user.id}).to_list(1000)
    else:
        projects = await db.projects.find().to_list(1000)
    
    return [Project(**project) for project in projects]

@api_router.put("/projects/{project_id}/status")
async def update_project_status(project_id: str, status: str, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager", "implementation_engineer"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    await db.projects.update_one(
        {"id": project_id},
        {"$set": {"status": status}}
    )
    
    return {"message": "Project status updated"}

@api_router.post("/projects/{project_id}/subtasks")
async def add_subtask(project_id: str, subtask_name: str, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["project_manager"]:
        raise HTTPException(status_code=403, detail="Access forbidden")
    
    subtask = ProjectSubtask(name=subtask_name, status="data_migration")
    
    await db.projects.update_one(
        {"id": project_id},
        {"$push": {"subtasks": subtask.dict()}}
    )
    
    return {"message": "Subtask added successfully"}

@api_router.put("/projects/{project_id}/subtasks/{subtask_id}")
async def update_subtask(project_id: str, subtask_id: str, status: str, assigned_to: Optional[str] = None, current_user: User = Depends(get_current_user)):
    update_data = {"subtasks.$.status": status}
    if assigned_to:
        update_data["subtasks.$.assigned_to"] = assigned_to
    
    await db.projects.update_one(
        {"id": project_id, "subtasks.id": subtask_id},
        {"$set": update_data}
    )
    
    return {"message": "Subtask updated successfully"}

# File upload endpoints
@api_router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    project_id: str = None,
    module_id: str = None,
    current_user: User = Depends(get_current_user)
):
    # Validate file type (added DOCX support)
    allowed_extensions = {".xlsx", ".xls", ".pdf", ".jpg", ".jpeg", ".png", ".docx", ".doc"}
    file_extension = Path(file.filename).suffix.lower()
    
    if file_extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="File type not allowed. Supported: XLS, XLSX, PDF, JPG, PNG, DOCX, DOC")
    
    # Create unique filename
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = uploads_dir / unique_filename
    
    # Save file
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Save file info to database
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

@api_router.get("/download/{file_id}")
async def download_file(file_id: str, current_user: User = Depends(get_current_user)):
    from fastapi.responses import FileResponse
    
    # Find file in database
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
        # Client dashboard
        projects = await db.projects.find({"client_id": current_user.id}).to_list(1000)
        total_projects = len(projects)
        
        status_counts = {}
        for project in projects:
            status = project.get("status", "unknown")
            status_counts[status] = status_counts.get(status, 0) + 1
        
        return {
            "total_projects": total_projects,
            "status_breakdown": status_counts,
            "role": "client"
        }
    else:
        # Manager/Engineer dashboard
        projects = await db.projects.find().to_list(1000)
        total_projects = len(projects)
        
        status_counts = {}
        for project in projects:
            status = project.get("status", "unknown")
            status_counts[status] = status_counts.get(status, 0) + 1
        
        total_users = await db.users.count_documents({})
        total_modules = await db.modules.count_documents({})
        
        return {
            "total_projects": total_projects,
            "total_users": total_users,
            "total_modules": total_modules,
            "status_breakdown": status_counts,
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