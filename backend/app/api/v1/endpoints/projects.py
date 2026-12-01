from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.core.dependencies import DBSession, CurrentUser
from app.models.repository import Repository
from app.schemas.project import ProjectCreate, ProjectListResponse, ProjectResponse, ProjectUpdate
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["Projects"])


async def _get_repo_counts(db: DBSession, project_ids: list[UUID]) -> dict[UUID, int]:
    if not project_ids:
        return {}
    rows = await db.execute(
        select(Repository.project_id, func.count(Repository.id))
        .where(Repository.project_id.in_(project_ids))
        .group_by(Repository.project_id)
    )
    return {row[0]: row[1] for row in rows.all()}


@router.get("", response_model=ProjectListResponse)
async def list_projects(
    current_user: CurrentUser,
    db: DBSession,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
):
    """List all projects owned by the current user."""
    svc = ProjectService(db)
    skip = (page - 1) * size
    projects, total = await svc.get_list(current_user.id, skip=skip, limit=size)
    counts = await _get_repo_counts(db, [p.id for p in projects])
    items = []
    for p in projects:
        resp = ProjectResponse.model_validate(p)
        resp.repository_count = counts.get(p.id, 0)
        items.append(resp)
    return ProjectListResponse(items=items, total=total, page=page, size=size)


@router.post("", response_model=ProjectResponse, status_code=201)
async def create_project(data: ProjectCreate, current_user: CurrentUser, db: DBSession):
    """Create a new project."""
    svc = ProjectService(db)
    project = await svc.create(current_user.id, data)
    return ProjectResponse.model_validate(project)


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: UUID, current_user: CurrentUser, db: DBSession):
    """Get project details."""
    svc = ProjectService(db)
    project = await svc.get_by_id(project_id, current_user.id)
    counts = await _get_repo_counts(db, [project.id])
    resp = ProjectResponse.model_validate(project)
    resp.repository_count = counts.get(project.id, 0)
    return resp


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID, data: ProjectUpdate, current_user: CurrentUser, db: DBSession
):
    """Update a project."""
    svc = ProjectService(db)
    project = await svc.update(project_id, current_user.id, data)
    counts = await _get_repo_counts(db, [project.id])
    resp = ProjectResponse.model_validate(project)
    resp.repository_count = counts.get(project.id, 0)
    return resp


@router.delete("/{project_id}", status_code=204)
async def delete_project(project_id: UUID, current_user: CurrentUser, db: DBSession):
    """Delete a project and all its repositories."""
    svc = ProjectService(db)
    await svc.delete(project_id, current_user.id)
