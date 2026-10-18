from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, File, Form, Query, UploadFile, Request

from app.core.dependencies import DBSession, CurrentUser
from app.schemas.repository import (
    FileContentResponse,
    FileTreeNode,
    RepositoryCreateGitHub,
    RepositoryResponse,
)
from app.services.repository_service import RepositoryService
from app.core.rate_limit import limiter

router = APIRouter(prefix="/repositories", tags=["Repositories"])


@router.get("", response_model=list[RepositoryResponse])
async def list_repositories(
    current_user: CurrentUser,
    db: DBSession,
    project_id: UUID = Query(...),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
):
    """List repositories for a project."""
    svc = RepositoryService(db, current_user.id)
    skip = (page - 1) * size
    repos = await svc.get_list(project_id, skip=skip, limit=size)
    return [RepositoryResponse.model_validate(r) for r in repos]


@router.post("/upload", response_model=RepositoryResponse, status_code=201)
@limiter.limit("5/minute")
async def upload_zip(
    request: Request,
    current_user: CurrentUser,
    db: DBSession,
    project_id: UUID = Form(...),
    name: str = Form(..., min_length=1, max_length=255),
    file: UploadFile = File(..., description="ZIP archive of the repository"),
):
    """Upload a ZIP archive and create a repository."""
    svc = RepositoryService(db, current_user.id)
    repo = await svc.create_from_zip(project_id=project_id, name=name, upload=file)
    return RepositoryResponse.model_validate(repo)


@router.post("/github", response_model=RepositoryResponse, status_code=201)
@limiter.limit("5/minute")
async def connect_github(
    request: Request,
    data: RepositoryCreateGitHub,
    current_user: CurrentUser,
    db: DBSession,
):
    """Connect a GitHub repository."""
    svc = RepositoryService(db, current_user.id)
    repo = await svc.create_from_github(project_id=data.project_id, data=data)
    return RepositoryResponse.model_validate(repo)


@router.get("/{repo_id}", response_model=RepositoryResponse)
async def get_repository(repo_id: UUID, current_user: CurrentUser, db: DBSession):
    """Get repository details."""
    svc = RepositoryService(db, current_user.id)
    repo = await svc.get_by_id(repo_id)
    return RepositoryResponse.model_validate(repo)


@router.get("/{repo_id}/tree", response_model=list[FileTreeNode])
async def get_file_tree(repo_id: UUID, current_user: CurrentUser, db: DBSession):
    """Get the file tree for the repository (VSCode-like)."""
    svc = RepositoryService(db, current_user.id)
    return await svc.get_file_tree(repo_id)


@router.get("/{repo_id}/files/{file_id}/content", response_model=FileContentResponse)
async def get_file_content(
    repo_id: UUID, file_id: UUID, current_user: CurrentUser, db: DBSession
):
    """Get the raw content of a specific file."""
    svc = RepositoryService(db, current_user.id)
    return await svc.get_file_content(repo_id, file_id)


@router.delete("/{repo_id}", status_code=204)
async def delete_repository(repo_id: UUID, current_user: CurrentUser, db: DBSession):
    """Delete a repository and all associated data."""
    svc = RepositoryService(db, current_user.id)
    await svc.delete(repo_id)
