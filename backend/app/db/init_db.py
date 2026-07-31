from __future__ import annotations

import structlog
from sqlalchemy import text

from app.db.session import engine
from app.db.base import Base

# Import all models so Alembic can discover them
from app.models import user, project, repository, review, review_history, file, folder, finding, ai_response, settings  # noqa

logger = structlog.get_logger(__name__)


async def init_db() -> None:
    """Create all tables if they don't exist (dev mode). Production uses Alembic."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized")
    except Exception as exc:
        logger.error("Database initialization failed", error=str(exc))
        raise
