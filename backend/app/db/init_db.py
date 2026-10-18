from __future__ import annotations

import structlog
from sqlalchemy import text

from app.db.session import engine

logger = structlog.get_logger(__name__)


async def init_db() -> None:
    """Verify database connectivity. Schema changes are applied by Alembic."""
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        logger.info("Database connection ready")
    except Exception as exc:
        logger.error("Database initialization failed", error=str(exc))
        raise
