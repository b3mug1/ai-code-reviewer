from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Query

from app.core.dependencies import DBSession, CurrentUser
from app.schemas.project import ProjectCreate, ProjectListResponse, ProjectResponse, ProjectUpdate
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["Projects"])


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
    items = [ProjectResponse.model_validate(p) for p in projects]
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
    return ProjectResponse.model_validate(project)


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID, data: ProjectUpdate, current_user: CurrentUser, db: DBSession
):
    """Update a project."""
    svc = ProjectService(db)
    project = await svc.update(project_id, current_user.id, data)
    return ProjectResponse.model_validate(project)


@router.delete("/{project_id}", status_code=204)
async def delete_project(project_id: UUID, current_user: CurrentUser, db: DBSession):
    """Delete a project and all its repositories."""
    svc = ProjectService(db)
    await svc.delete(project_id, current_user.id)
