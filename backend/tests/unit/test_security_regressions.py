from __future__ import annotations

import sys
import types
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi import Response
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

import app.models  # noqa: F401 - register all tables
from app.core.exceptions import NotFoundException, UnauthorizedException
from app.db.base import Base
from app.models.file import RepositoryFile
from app.models.project import Project
from app.models.repository import Repository
from app.models.review import Review
from app.models.user import User
from app.schemas.finding import FindingFilter
from app.schemas.review import ReviewCreate
from app.services.auth_service import AuthService
from app.services.repository_service import RepositoryService
from app.services.review_service import ReviewService
from app.utils.file_scanner import safe_repository_file, scan_repository
from app.utils.report_generator import generate_pdf_report
from app.api.v1.endpoints.auth import _set_refresh_cookie
from app.core.config import settings
from app.core.dependencies import get_db
from app.core.rate_limit import limiter
from app.main import app


class MemoryRedis:
    def __init__(self) -> None:
        self.data: dict[str, bytes] = {}

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args):
        return None

    async def setex(self, key: str, _ttl: int, value: str):
        self.data[key] = value.encode()

    async def getdel(self, key: str):
        return self.data.pop(key, None)

    async def delete(self, key: str):
        self.data.pop(key, None)


@pytest.mark.asyncio
async def test_repository_and_review_access_is_scoped_to_owner(tmp_path: Path) -> None:
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    try:
        async with async_sessionmaker(engine, expire_on_commit=False)() as db:
            owner = User(id=uuid4(), email="owner@example.test", hashed_password="unused")
            stranger = User(id=uuid4(), email="stranger@example.test", hashed_password="unused")
            project = Project(id=uuid4(), owner_id=owner.id, name="Private")
            root = tmp_path / "private"
            root.mkdir()
            (root / "safe.py").write_text("print('private')", encoding="utf-8")
            repository = Repository(id=uuid4(), project_id=project.id, name="Private repo", local_path=str(root))
            file = RepositoryFile(id=uuid4(), repository_id=repository.id, path="safe.py", name="safe.py")
            review = Review(id=uuid4(), repository_id=repository.id, model_used="apex")
            db.add_all([owner, stranger, project, repository, file, review])
            await db.commit()

            repos = RepositoryService(db, stranger.id)
            reviews = ReviewService(db, stranger.id)
            with pytest.raises(NotFoundException):
                await repos.get_list(project.id)
            with pytest.raises(NotFoundException):
                await repos.get_by_id(repository.id)
            with pytest.raises(NotFoundException):
                await repos.get_file_tree(repository.id)
            with pytest.raises(NotFoundException):
                await repos.get_file_content(repository.id, file.id)
            with pytest.raises(NotFoundException):
                await repos.delete(repository.id)
            with pytest.raises(NotFoundException):
                await reviews.create_review(ReviewCreate(repository_id=repository.id, model="apex"))
            with pytest.raises(NotFoundException):
                await reviews.get_repo_reviews(repository.id)
            with pytest.raises(NotFoundException):
                await reviews.get_by_id(review.id)
            with pytest.raises(NotFoundException):
                await reviews.get_findings(review.id, FindingFilter())
            with pytest.raises(NotFoundException):
                await reviews.cancel_review(review.id)
            with pytest.raises(NotFoundException):
                await reviews.get_report_data(review.id)

            assert (await RepositoryService(db, owner.id).get_by_id(repository.id)).id == repository.id
    finally:
        await engine.dispose()


def test_scanner_rejects_paths_outside_repository(tmp_path: Path) -> None:
    root = tmp_path / "repo"
    root.mkdir()
    (root / "safe.py").write_text("print('safe')", encoding="utf-8")
    outside = tmp_path / "secret.py"
    outside.write_text("secret", encoding="utf-8")

    with pytest.raises(ValueError):
        safe_repository_file(root, "../secret.py")
    try:
        (root / "linked.py").symlink_to(outside)
    except (OSError, NotImplementedError):
        pytest.skip("Creating symlinks is unavailable on this host")

    assert [item.path for item in scan_repository(root).files] == ["safe.py"]
    with pytest.raises(ValueError):
        safe_repository_file(root, "linked.py")


@pytest.mark.asyncio
async def test_refresh_token_is_single_use_and_logout_revokes_it(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_redis = MemoryRedis()
    monkeypatch.setattr("app.services.auth_service.Redis.from_url", lambda _url: fake_redis)

    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    try:
        async with async_sessionmaker(engine, expire_on_commit=False)() as db:
            user = User(id=uuid4(), email="tokens@example.test", hashed_password="unused")
            db.add(user)
            await db.commit()
            service = AuthService(db)

            initial = await service._build_tokens(user)
            rotated = await service.refresh(initial.refresh_token)
            with pytest.raises(UnauthorizedException):
                await service.refresh(initial.refresh_token)
            await service.logout(rotated.refresh_token)
            with pytest.raises(UnauthorizedException):
                await service.refresh(rotated.refresh_token)
    finally:
        await engine.dispose()


def test_pdf_renderer_refuses_external_resources(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    class FakeHTML:
        def __init__(self, *, string: str, url_fetcher):
            assert "127.0.0.1" in string
            with pytest.raises(ValueError):
                url_fetcher("http://127.0.0.1/private")

        def write_pdf(self, path: str) -> None:
            Path(path).write_bytes(b"%PDF-test")

    fake_module = types.ModuleType("weasyprint")
    fake_module.HTML = FakeHTML
    fake_module.CSS = object
    monkeypatch.setitem(sys.modules, "weasyprint", fake_module)
    path = tmp_path / "report.pdf"
    generate_pdf_report({
        "repository_name": '<img src="http://127.0.0.1/private">',
        "scores": {},
    }, path)
    assert path.read_bytes() == b"%PDF-test"


def test_refresh_cookie_is_httponly_and_secure_in_production(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "APP_ENV", "production")
    response = Response()
    _set_refresh_cookie(response, "test-token")
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "secure" in cookie
    assert "samesite=strict" in cookie
    assert "path=/api/v1/auth" in cookie


@pytest.mark.asyncio
async def test_auth_endpoints_rotate_cookie_without_exposing_refresh_token(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    fake_redis = MemoryRedis()
    monkeypatch.setattr("app.services.auth_service.Redis.from_url", lambda _url: fake_redis)
    previous_enabled = limiter.enabled
    limiter.enabled = False
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    try:
        async with async_sessionmaker(engine, expire_on_commit=False)() as db:
            async def override_get_db():
                yield db

            app.dependency_overrides[get_db] = override_get_db
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://localhost:8000"
            ) as client:
                registered = await client.post("/api/v1/auth/register", json={
                    "email": "cookie@example.com", "password": "secure-password-123",
                })
                assert registered.status_code == 201, registered.json()
                login = await client.post("/api/v1/auth/login", json={
                    "email": "cookie@example.com", "password": "secure-password-123",
                }, headers={"Origin": "http://localhost:5000"})
                assert login.status_code == 200
                assert "refresh_token" not in login.json()
                assert "httponly" in login.headers["set-cookie"].lower()
                assert login.headers["access-control-allow-credentials"] == "true"
                access_token = login.json()["access_token"]
                me = await client.get("/api/v1/auth/me", headers={
                    "Authorization": f"Bearer {access_token}",
                })
                assert me.status_code == 200

                refreshed = await client.post("/api/v1/auth/refresh")
                assert refreshed.status_code == 200
                assert refreshed.json()["access_token"] != access_token
                assert "refresh_token" not in refreshed.json()
                assert (await client.post("/api/v1/auth/logout")).status_code == 204
                assert (await client.post("/api/v1/auth/refresh")).status_code == 401
    finally:
        app.dependency_overrides.clear()
        limiter.enabled = previous_enabled
        await engine.dispose()
