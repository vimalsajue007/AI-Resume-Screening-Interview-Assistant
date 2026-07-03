import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings:
    PROJECT_NAME: str = "AI Resume Screening & Interview Assistant"
    API_V1_PREFIX: str = ""

    # Database — defaults to SQLite for zero-config local runs.
    # Set DATABASE_URL to a MySQL/Postgres URL to switch, e.g.
    # mysql+pymysql://user:pass@localhost:3306/resume_screening
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'app.db'}")

    # Auth
    SECRET_KEY: str = os.getenv("SECRET_KEY", "change-this-secret-key-in-production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

    # File storage
    UPLOAD_DIR: Path = BASE_DIR / "uploads"

    # AI engine: "local" (default, no key needed), "openai", or "gemini"
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "local")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # CORS
    CORS_ORIGINS: list = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

    # Email (interview invitations). If SMTP_HOST is unset, the app runs in
    # "dry-run" mode: invitations are composed and returned in the API
    # response instead of actually being sent, so the feature is fully
    # demoable without real mail credentials.
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "shaajue08@gmail.com")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "gwnd dcqf squk ycrt")
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "no-reply@hirelens.app")
    SMTP_USE_TLS: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    COMPANY_NAME: str = os.getenv("COMPANY_NAME", "HireLens")

settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
