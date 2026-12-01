from __future__ import annotations

from typing import Optional
from uuid import UUID

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.finding import Finding
from app.repositories.base import BaseRepository


class FindingRepository(BaseRepository[Finding]):
    model = Finding

    @staticmethod
    def _escape_like(value: str) -> str:
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

    async def get_review_findings(
        self,
        review_id: UUID,
        severity: Optional[list[str]] = None,
        category: Optional[list[str]] = None,
        file_path: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Finding]:
        stmt = select(Finding).where(Finding.review_id == review_id)

        if severity:
            stmt = stmt.where(Finding.severity.in_(severity))
        if category:
            stmt = stmt.where(Finding.category.in_(category))
        if file_path:
            escaped_path = self._escape_like(file_path)
            stmt = stmt.where(Finding.file_path.ilike(f"%{escaped_path}%", escape="\\"))

        stmt = stmt.order_by(
            Finding.severity.desc(),  # critical first
            Finding.created_at,
        ).offset(skip).limit(limit)

        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def count_review_findings(
        self,
        review_id: UUID,
        severity: Optional[list[str]] = None,
    ) -> int:
        stmt = select(func.count()).select_from(Finding).where(Finding.review_id == review_id)
        if severity:
            stmt = stmt.where(Finding.severity.in_(severity))
        result = await self.db.execute(stmt)
        return result.scalar_one()

    async def get_severity_stats(self, review_id: UUID) -> dict[str, int]:
        result = await self.db.execute(
            select(Finding.severity, func.count(Finding.id))
            .where(Finding.review_id == review_id)
            .group_by(Finding.severity)
        )
        return {row[0]: row[1] for row in result.all()}

    async def get_category_stats(self, review_id: UUID) -> dict[str, int]:
        result = await self.db.execute(
            select(Finding.category, func.count(Finding.id))
            .where(Finding.review_id == review_id)
            .group_by(Finding.category)
        )
        return {row[0]: row[1] for row in result.all()}

    async def bulk_create(self, findings: list[Finding]) -> list[Finding]:
        self.db.add_all(findings)
        await self.db.commit()
        return findings

    async def search_findings(
        self,
        user_id: UUID,
        query: str,
        severity: Optional[list[str]] = None,
        category: Optional[list[str]] = None,
        skip: int = 0,
        limit: int = 20,
    ) -> list[Finding]:
        from app.models.review import Review
        from app.models.repository import Repository
        from app.models.project import Project

        escaped_query = self._escape_like(query)
        stmt = (
            select(Finding)
            .join(Review, Finding.review_id == Review.id)
            .join(Repository, Review.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(
                Project.owner_id == user_id,
                Finding.title.ilike(f"%{escaped_query}%", escape="\\"),
            )
        )
        if severity:
            stmt = stmt.where(Finding.severity.in_(severity))
        if category:
            stmt = stmt.where(Finding.category.in_(category))

        stmt = stmt.offset(skip).limit(limit)
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def count_search_findings(
        self,
        user_id: UUID,
        query: str,
        severity: Optional[list[str]] = None,
        category: Optional[list[str]] = None,
    ) -> int:
        from app.models.review import Review
        from app.models.repository import Repository
        from app.models.project import Project

        escaped_query = self._escape_like(query)
        stmt = (
            select(func.count())
            .select_from(Finding)
            .join(Review, Finding.review_id == Review.id)
            .join(Repository, Review.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(
                Project.owner_id == user_id,
                Finding.title.ilike(f"%{escaped_query}%", escape="\\"),
            )
        )
        if severity:
            stmt = stmt.where(Finding.severity.in_(severity))
        if category:
            stmt = stmt.where(Finding.category.in_(category))

        result = await self.db.execute(stmt)
        return result.scalar_one()
