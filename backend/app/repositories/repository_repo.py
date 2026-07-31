from __future__ import annotations

from typing import Optional
from uuid import UUID

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.repository import Repository
from app.models.file import RepositoryFile
from app.models.folder import Folder
from app.repositories.base import BaseRepository


class RepositoryRepository(BaseRepository[Repository]):
    model = Repository

    async def get_project_repos(
        self, project_id: UUID, skip: int = 0, limit: int = 100
    ) -> list[Repository]:
        result = await self.db.execute(
            select(Repository)
            .where(Repository.project_id == project_id)
            .order_by(Repository.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_with_files(self, repo_id: UUID) -> Optional[Repository]:
        result = await self.db.execute(
            select(Repository)
            .options(
                selectinload(Repository.files),
                selectinload(Repository.folders),
            )
            .where(Repository.id == repo_id)
        )
        return result.scalar_one_or_none()

    async def get_files(self, repo_id: UUID) -> list[RepositoryFile]:
        result = await self.db.execute(
            select(RepositoryFile)
            .where(RepositoryFile.repository_id == repo_id)
            .order_by(RepositoryFile.path)
        )
        return list(result.scalars().all())

    async def get_folders(self, repo_id: UUID) -> list[Folder]:
        result = await self.db.execute(
            select(Folder)
            .where(Folder.repository_id == repo_id)
            .order_by(Folder.path)
        )
        return list(result.scalars().all())

    async def get_file_by_path(self, repo_id: UUID, path: str) -> Optional[RepositoryFile]:
        result = await self.db.execute(
            select(RepositoryFile).where(
                and_(
                    RepositoryFile.repository_id == repo_id,
                    RepositoryFile.path == path,
                )
            )
        )
        return result.scalar_one_or_none()
