import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env_file_path = os.path.join(BASE_DIR, ".env")
if os.path.exists(env_file_path):
    load_dotenv(env_file_path, override=True)

def _resolve_redirect_uri() -> str:
    is_render = bool(os.getenv("RENDER") or os.getenv("RENDER_SERVICE_ID") or os.getenv("RENDER_EXTERNAL_URL"))
    val = os.getenv("GOOGLE_REDIRECT_URI", "").strip()
    if is_render:
        if not val or "localhost" in val or "127.0.0.1" in val:
            return "https://researchmentor-ai-2-0.onrender.com/api/auth/google/callback"
    return val or "http://127.0.0.1:8080/api/auth/google/callback"

def _resolve_frontend_url() -> str:
    is_render = bool(os.getenv("RENDER") or os.getenv("RENDER_SERVICE_ID") or os.getenv("RENDER_EXTERNAL_URL"))
    val = os.getenv("FRONTEND_URL", "").strip()
    if is_render:
        if not val or "localhost" in val or "127.0.0.1" in val:
            return "https://research-mentor-ai-six.vercel.app"
    return val or "http://localhost:5173"

class Settings(BaseSettings):
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "ResearchMentor AI")
    API_V1_STR: str = "/api"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "researchmentor-ai-super-secret-jwt-key-2026-secure-academic-token")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./researchmentor.db")
    
    # Paper limit
    MAX_PAPERS_PER_WORKSPACE: int = int(os.getenv("MAX_PAPERS_PER_WORKSPACE", "5"))
    
    # Demo and Admin Accounts
    RESEARCHER_DEMO_EMAIL: str = os.getenv("RESEARCHER_DEMO_EMAIL", "researcher@university.edu")
    RESEARCHER_DEMO_PASSWORD: str = os.getenv("RESEARCHER_DEMO_PASSWORD", "researcher123")
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "malathimalu@admin.com")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "saranvijay8590")
    ADMIN_PASSWORD_HASH: str = os.getenv("ADMIN_PASSWORD_HASH", "")
    
    # Directories
    BASE_DIR: str = BASE_DIR
    UPLOAD_DIR: str = os.path.join(BASE_DIR, "uploads")
    VECTOR_DIR: str = os.path.join(BASE_DIR, "vector_indices")
    
    # AI / LLM Configuration
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    LLM_MODEL: str = os.getenv("LLM_MODEL", "gpt-4o-mini")
    LLM_TEMPERATURE: float = float(os.getenv("LLM_TEMPERATURE", "0.1"))
    
    # Google OAuth 2.0 / OpenID Connect
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")
    GOOGLE_REDIRECT_URI: str = _resolve_redirect_uri()
    FRONTEND_URL: str = _resolve_frontend_url()
    ADMIN_GOOGLE_EMAIL: str = os.getenv("ADMIN_GOOGLE_EMAIL", "")

    class Config:
        case_sensitive = True

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.VECTOR_DIR, exist_ok=True)

