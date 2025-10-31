from fastapi import FastAPI, APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET_KEY', 'your-secret-key')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
JWT_EXPIRY_DAYS = int(os.environ.get('JWT_EXPIRY_DAYS', 7))

# Local Storage Configuration
STORAGE_TYPE = os.environ.get('STORAGE_TYPE', 'local')  # 'local' or 's3'
UPLOAD_DIR = Path(__file__).parent / 'uploads'
AUDIO_DIR = UPLOAD_DIR / 'audio'
COVERS_DIR = UPLOAD_DIR / 'covers'

# Create upload directories
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
COVERS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Mount static files for serving uploads
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    role: str = "user"  # user, artist, admin
    plan: str = "free"  # free, basic, premium
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Song(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    artist_id: str
    artist_name: str
    album: Optional[str] = None
    genre: Optional[str] = None
    duration: Optional[int] = None
    file_url: str
    cover_image_url: Optional[str] = None
    status: str = "pending"  # pending, approved, rejected
    upload_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    approval_date: Optional[datetime] = None
    play_count: int = 0
    rejection_reason: Optional[str] = None

class Playlist(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: Optional[str] = None
    song_ids: List[str] = []
    cover_image: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlaylistCreate(BaseModel):
    name: str
    description: Optional[str] = None

class PlayHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    song_id: str
    played_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed: bool = False

# Helper Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_token(user_id: str, email: str, role: str) -> str:
    expiry = datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRY_DAYS)
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": expiry
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

async def require_role(role: str, user: dict = Depends(get_current_user)):
    if user["role"] != role:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return user

def save_upload_file(upload_file: UploadFile, folder: str) -> str:
    """Save uploaded file to local storage"""
    try:
        # Generate unique filename
        file_extension = Path(upload_file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        
        # Determine directory based on folder type
        if folder == "audio":
            save_dir = AUDIO_DIR
        elif folder == "covers":
            save_dir = COVERS_DIR
        else:
            save_dir = UPLOAD_DIR / folder
            save_dir.mkdir(parents=True, exist_ok=True)
        
        # Save file
        file_path = save_dir / unique_filename
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(upload_file.file, buffer)
        
        # Return URL path for accessing the file
        backend_url = os.environ.get('BACKEND_URL', 'http://localhost:8001')
        return f"{backend_url}/uploads/{folder}/{unique_filename}"
    except Exception as e:
        logging.error(f"File upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to upload file: {str(e)}")

# Initialize admin user on startup
@app.on_event("startup")
async def initialize_admin():
    admin_email = "theroyalsvalley@gmail.com"
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        admin_user = User(
            email=admin_email,
            full_name="Admin",
            role="admin",
            plan="premium"
        )
        doc = admin_user.model_dump()
        doc['password'] = hash_password("admin123")
        doc['created_at'] = doc['created_at'].isoformat()
        await db.users.insert_one(doc)
        logging.info("Admin user created successfully")

# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role
    )
    doc = user.model_dump()
    doc['password'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    token = create_token(user.id, user.email, user.role)
    
    return {
        "token": token,
        "user": user.model_dump()
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['email'], user['role'])
    user.pop('password')
    user.pop('_id')
    
    return {
        "token": token,
        "user": user
    }

# Song Routes
@api_router.post("/songs/upload")
async def upload_song(
    title: str = Form(...),
    album: Optional[str] = Form(None),
    genre: Optional[str] = Form(None),
    duration: Optional[int] = Form(None),
    audio_file: UploadFile = File(...),
    cover_image: Optional[UploadFile] = File(None),
    user: dict = Depends(get_current_user)
):
    if user['role'] not in ['artist', 'admin']:
        raise HTTPException(status_code=403, detail="Only artists can upload songs")
    
    file_url = save_upload_file(audio_file, "audio")
    cover_url = save_upload_file(cover_image, "covers") if cover_image else None
    
    song = Song(
        title=title,
        artist_id=user['id'],
        artist_name=user['full_name'],
        album=album,
        genre=genre,
        duration=duration,
        file_url=file_url,
        cover_image_url=cover_url
    )
    
    doc = song.model_dump()
    doc['upload_date'] = doc['upload_date'].isoformat()
    await db.songs.insert_one(doc)
    
    return song

@api_router.get("/songs", response_model=List[Song])
async def get_songs(genre: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {"status": "approved"}
    if genre:
        query["genre"] = genre
    
    songs = await db.songs.find(query, {"_id": 0}).to_list(1000)
    for song in songs:
        if isinstance(song['upload_date'], str):
            song['upload_date'] = datetime.fromisoformat(song['upload_date'])
        if song.get('approval_date') and isinstance(song['approval_date'], str):
            song['approval_date'] = datetime.fromisoformat(song['approval_date'])
    return songs

@api_router.get("/songs/{song_id}", response_model=Song)
async def get_song(song_id: str, user: dict = Depends(get_current_user)):
    song = await db.songs.find_one({"id": song_id}, {"_id": 0})
    if not song:
        raise HTTPException(status_code=404, detail="Song not found")
    
    if isinstance(song['upload_date'], str):
        song['upload_date'] = datetime.fromisoformat(song['upload_date'])
    if song.get('approval_date') and isinstance(song['approval_date'], str):
        song['approval_date'] = datetime.fromisoformat(song['approval_date'])
    
    return song

@api_router.post("/songs/{song_id}/play")
async def play_song(song_id: str, user: dict = Depends(get_current_user)):
    await db.songs.update_one({"id": song_id}, {"$inc": {"play_count": 1}})
    
    play_history = PlayHistory(
        user_id=user['id'],
        song_id=song_id
    )
    doc = play_history.model_dump()
    doc['played_at'] = doc['played_at'].isoformat()
    await db.play_history.insert_one(doc)
    
    return {"message": "Play recorded"}

# Playlist Routes
@api_router.post("/playlists", response_model=Playlist)
async def create_playlist(playlist_data: PlaylistCreate, user: dict = Depends(get_current_user)):
    playlist = Playlist(
        user_id=user['id'],
        name=playlist_data.name,
        description=playlist_data.description
    )
    
    doc = playlist.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.playlists.insert_one(doc)
    
    return playlist

@api_router.get("/playlists", response_model=List[Playlist])
async def get_playlists(user: dict = Depends(get_current_user)):
    playlists = await db.playlists.find({"user_id": user['id']}, {"_id": 0}).to_list(1000)
    for playlist in playlists:
        if isinstance(playlist['created_at'], str):
            playlist['created_at'] = datetime.fromisoformat(playlist['created_at'])
        if isinstance(playlist['updated_at'], str):
            playlist['updated_at'] = datetime.fromisoformat(playlist['updated_at'])
    return playlists

@api_router.post("/playlists/{playlist_id}/songs/{song_id}")
async def add_song_to_playlist(playlist_id: str, song_id: str, user: dict = Depends(get_current_user)):
    playlist = await db.playlists.find_one({"id": playlist_id, "user_id": user['id']})
    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")
    
    await db.playlists.update_one(
        {"id": playlist_id},
        {
            "$addToSet": {"song_ids": song_id},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    return {"message": "Song added to playlist"}

@api_router.delete("/playlists/{playlist_id}/songs/{song_id}")
async def remove_song_from_playlist(playlist_id: str, song_id: str, user: dict = Depends(get_current_user)):
    await db.playlists.update_one(
        {"id": playlist_id, "user_id": user['id']},
        {
            "$pull": {"song_ids": song_id},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    return {"message": "Song removed from playlist"}

# Artist Routes
@api_router.get("/artist/songs", response_model=List[Song])
async def get_artist_songs(user: dict = Depends(get_current_user)):
    if user['role'] not in ['artist', 'admin']:
        raise HTTPException(status_code=403, detail="Artists only")
    
    songs = await db.songs.find({"artist_id": user['id']}, {"_id": 0}).to_list(1000)
    for song in songs:
        if isinstance(song['upload_date'], str):
            song['upload_date'] = datetime.fromisoformat(song['upload_date'])
        if song.get('approval_date') and isinstance(song['approval_date'], str):
            song['approval_date'] = datetime.fromisoformat(song['approval_date'])
    return songs

@api_router.get("/artist/stats")
async def get_artist_stats(user: dict = Depends(get_current_user)):
    if user['role'] not in ['artist', 'admin']:
        raise HTTPException(status_code=403, detail="Artists only")
    
    songs = await db.songs.find({"artist_id": user['id']}).to_list(1000)
    total_plays = sum(song.get('play_count', 0) for song in songs)
    
    return {
        "total_songs": len(songs),
        "approved_songs": len([s for s in songs if s['status'] == 'approved']),
        "pending_songs": len([s for s in songs if s['status'] == 'pending']),
        "rejected_songs": len([s for s in songs if s['status'] == 'rejected']),
        "total_plays": total_plays
    }

# Admin Routes
@api_router.get("/admin/pending-songs", response_model=List[Song])
async def get_pending_songs(user: dict = Depends(get_current_user)):
    if user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admins only")
    
    songs = await db.songs.find({"status": "pending"}, {"_id": 0}).to_list(1000)
    for song in songs:
        if isinstance(song['upload_date'], str):
            song['upload_date'] = datetime.fromisoformat(song['upload_date'])
    return songs

@api_router.post("/admin/songs/{song_id}/approve")
async def approve_song(song_id: str, approved: bool, reason: Optional[str] = None, user: dict = Depends(get_current_user)):
    if user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admins only")
    
    status = "approved" if approved else "rejected"
    update_data = {
        "status": status,
        "approval_date": datetime.now(timezone.utc).isoformat()
    }
    
    if not approved and reason:
        update_data["rejection_reason"] = reason
    
    await db.songs.update_one({"id": song_id}, {"$set": update_data})
    
    return {"message": f"Song {status}"}

@api_router.get("/admin/stats")
async def get_admin_stats(user: dict = Depends(get_current_user)):
    if user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Admins only")
    
    total_users = await db.users.count_documents({})
    total_songs = await db.songs.count_documents({})
    pending_songs = await db.songs.count_documents({"status": "pending"})
    approved_songs = await db.songs.count_documents({"status": "approved"})
    
    return {
        "total_users": total_users,
        "total_songs": total_songs,
        "pending_songs": pending_songs,
        "approved_songs": approved_songs
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()