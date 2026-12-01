from __future__ import annotations

import os
from pathlib import Path
from typing import Any, List, Optional

from pydantic import AnyHttpUrl, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[3] / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Application ────────────────────────────────────────────
    APP_NAME: str = "AI Code Reviewer"
    APP_ENV: str = "development"
    APP_DEBUG: bool = False
    API_V1_STR: str = "/api/v1"
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent

    # ── Security ───────────────────────────────────────────────
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── Database ───────────────────────────────────────────────
    DATABASE_URL: str
    DATABASE_POOL_SIZE: int = 10
    DATABASE_MAX_OVERFLOW: int = 20

    # ── Redis ──────────────────────────────────────────────────
    REDIS_URL: str
    REDIS_PASSWORD: Optional[str] = None

    # ── Celery ─────────────────────────────────────────────────
    CELERY_BROKER_URL: str
    CELERY_RESULT_BACKEND: str
    CELERY_TASK_SERIALIZER: str = "json"
    CELERY_RESULT_SERIALIZER: str = "json"
    CELERY_ACCEPT_CONTENT: List[str] = ["json"]
    CELERY_TIMEZONE: str = "UTC"

    # ── Token Harbor ───────────────────────────────────────
    TOKENHARBOR_BASE_URL: str = "https://tokenharbor.ai/v1"
    TOKENHARBOR_API_KEY: Optional[str] = None
    TOKENHARBOR_TIMEOUT: int = 120
    TOKENHARBOR_DEFAULT_MODEL: str = "deepseek-v4.1-flash:free"
    TOKENHARBOR_ALLOWED_MODELS: List[str] = ["deepseek-v4.1-flash:free"]

    # ── Analysis Concurrency ───────────────────────────────
    ANALYSIS_CONCURRENCY: int = 4  # Max parallel Token Harbor calls
    MAX_ACTIVE_REVIEWS_PER_USER: int = 3
    MAX_REVIEWS_PER_DAY: int = 30

    # ── Storage ────────────────────────────────────────────────
    UPLOAD_DIR: Path = Path("/app/uploads")
    REPORTS_DIR: Path = Path("/app/reports")
    TEMP_DIR: Path = Path("/app/temp")
    MAX_UPLOAD_SIZE_MB: int = 500
    MAX_REPOSITORY_FILES: int = 10_000
    MAX_REPOSITORY_SIZE_MB: int = 1024

    # ── CORS ───────────────────────────────────────────────────
    CORS_ORIGINS: List[str] = [
        "http://localhost:5000",
        "http://127.0.0.1:5000",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # ── Rate Limiting ──────────────────────────────────────────
    RATE_LIMIT_PER_MINUTE: int = 60

    # ── GitHub ─────────────────────────────────────────────────
    GITHUB_TOKEN: Optional[str] = None

    # ── File Analysis ──────────────────────────────────────────
    MAX_FILE_SIZE_KB: int = 500
    CHUNK_SIZE_LINES: int = 200
    CHUNK_OVERLAP_LINES: int = 20

    # Folders/files to ignore during analysis
    IGNORED_DIRS: List[str] = [
        "node_modules", "venv", ".venv", ".git", "dist",
        "build", "target", "__pycache__", ".pytest_cache",
        ".mypy_cache", "coverage", ".next", "out", ".nuxt",
        "vendor", "bin", "obj", ".idea", ".vscode",
    ]
    IGNORED_EXTENSIONS: List[str] = [
        ".pyc", ".pyo", ".class", ".o", ".so", ".dll",
        ".exe", ".bin", ".lock", ".log", ".DS_Store",
        ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico",
        ".pdf", ".zip", ".tar", ".gz", ".rar",
        ".woff", ".woff2", ".ttf", ".eot",
        ".mp4", ".mp3", ".wav", ".avi",
    ]

    @field_validator("SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        lowered = value.lower()
        if len(value) < 32 or any(marker in lowered for marker in (
            "changeme", "your-super-secret", "replace-me", "example", "placeholder"
        )):
            raise ValueError("SECRET_KEY must be a random value of at least 32 characters")
        return value

    @field_validator("UPLOAD_DIR", "REPORTS_DIR", "TEMP_DIR", mode="before")
    @classmethod
    def create_dirs(cls, v: Any) -> Path:
        path = Path(v)
        try:
            path.mkdir(parents=True, exist_ok=True)
        except OSError:
            pass
        return path

    @property
    def max_upload_size_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    @property
    def sync_database_url(self) -> str:
        """Synchronous DB URL for Alembic migrations."""
        return self.DATABASE_URL.replace("+asyncpg", "+psycopg2")


settings = Settings()
