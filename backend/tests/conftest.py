from __future__ import annotations

import asyncio
import os
import tempfile

os.environ.setdefault("SECRET_KEY", "test-secret-key-with-at-least-32-chars-0000")
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://reviewer:reviewerpass@localhost:5432/ai_reviewer_test")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/0")
os.environ.setdefault("CELERY_BROKER_URL", "amqp://guest:guest@localhost:5672//")
os.environ.setdefault("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
_test_tmp = tempfile.gettempdir()
os.environ.setdefault("UPLOAD_DIR", os.path.join(_test_tmp, "ai_reviewer_test_uploads"))
os.environ.setdefault("REPORTS_DIR", os.path.join(_test_tmp, "ai_reviewer_test_reports"))
os.environ.setdefault("TEMP_DIR", os.path.join(_test_tmp, "ai_reviewer_test_temp"))

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.db.base import Base
from app.main import app
from app.core.dependencies import get_db
from app.core.rate_limit import limiter

TEST_DATABASE_URL = "postgresql+asyncpg://reviewer:reviewerpass@localhost:5432/ai_reviewer_test"

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    engine = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(test_engine):
    session_factory = async_sessionmaker(test_engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(db_session):
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    previous_enabled = limiter.enabled
    limiter.enabled = False
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            yield ac
    finally:
        limiter.enabled = previous_enabled
        app.dependency_overrides.clear()
