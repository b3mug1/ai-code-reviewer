from __future__ import annotations

from typing import Optional
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.project import Project
from app.repositories.base import BaseRepository


class ProjectRepository(BaseRepository[Project]):
    model = Project

    async def get_user_projects(
        self, owner_id: UUID, skip: int = 0, limit: int = 100
    ) -> list[Project]:
        result = await self.db.execute(
            select(Project)
            .where(Project.owner_id == owner_id)
            .order_by(Project.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def count_user_projects(self, owner_id: UUID) -> int:
        result = await self.db.execute(
            select(func.count()).select_from(Project).where(Project.owner_id == owner_id)
        )
        return result.scalar_one()

    async def get_with_repos(self, project_id: UUID, owner_id: UUID) -> Optional[Project]:
        result = await self.db.execute(
            select(Project)
            .options(selectinload(Project.repositories))
            .where(Project.id == project_id, Project.owner_id == owner_id)
        )
        return result.scalar_one_or_none()
