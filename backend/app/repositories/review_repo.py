from __future__ import annotations

from typing import Optional
from uuid import UUID

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.review import Review
from app.models.review_history import ReviewHistory
from app.repositories.base import BaseRepository


class ReviewRepository(BaseRepository[Review]):
    model = Review

    async def get_repo_reviews(
        self, repository_id: UUID, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        result = await self.db.execute(
            select(Review)
            .where(Review.repository_id == repository_id)
            .order_by(Review.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_latest_for_repo(self, repository_id: UUID) -> Optional[Review]:
        result = await self.db.execute(
            select(Review)
            .where(Review.repository_id == repository_id)
            .order_by(Review.created_at.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def add_history_event(
        self,
        review_id: UUID,
        event: str,
        message: Optional[str] = None,
    ) -> ReviewHistory:
        history = ReviewHistory(review_id=review_id, event=event, message=message)
        self.db.add(history)
        await self.db.commit()
        return history

    async def get_user_reviews(self, user_id: UUID, skip: int = 0, limit: int = 20) -> list[Review]:
        """Get all reviews for repositories owned by a user (via project.owner_id)."""
        from app.models.repository import Repository
        from app.models.project import Project

        result = await self.db.execute(
            select(Review)
            .join(Repository, Review.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(Project.owner_id == user_id)
            .order_by(Review.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())
