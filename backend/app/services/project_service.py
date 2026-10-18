from __future__ import annotations

from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.project import Project
from app.repositories.project_repo import ProjectRepository
from app.schemas.project import ProjectCreate, ProjectUpdate


class ProjectService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = ProjectRepository(db)

    async def create(self, owner_id: UUID, data: ProjectCreate) -> Project:
        project = Project(
            owner_id=owner_id,
            name=data.name,
            description=data.description,
        )
        return await self.repo.create(project)

    async def get_list(
        self,
        owner_id: UUID,
        skip: int = 0,
        limit: int = 20,
    ) -> tuple[list[Project], int]:
        projects = await self.repo.get_user_projects(owner_id, skip=skip, limit=limit)
        total = await self.repo.count_user_projects(owner_id)
        return projects, total

    async def get_by_id(self, project_id: UUID, owner_id: UUID) -> Project:
        project = await self.repo.get_by_id(project_id)
        if not project:
            raise NotFoundException("Project")
        if project.owner_id != owner_id:
            raise ForbiddenException()
        return project

    async def update(self, project_id: UUID, owner_id: UUID, data: ProjectUpdate) -> Project:
        project = await self.get_by_id(project_id, owner_id)
        updates = data.model_dump(exclude_unset=True)
        return await self.repo.update(project, **updates)

    async def delete(self, project_id: UUID, owner_id: UUID) -> None:
        project = await self.get_by_id(project_id, owner_id)
        from app.services.repository_service import RepositoryService
        from app.models.repository import Repository
        from sqlalchemy import select

        result = await self.db.execute(select(Repository.id).where(Repository.project_id == project_id))
        repository_service = RepositoryService(self.db, owner_id)
        for repository_id in result.scalars().all():
            await repository_service.delete(repository_id)
        await self.repo.delete(project)
