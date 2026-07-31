from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException, ForbiddenException
from app.models.review import Review, ReviewStatus, ReviewScope
from app.repositories.review_repo import ReviewRepository
from app.repositories.finding_repo import FindingRepository
from app.repositories.repository_repo import RepositoryRepository
from app.schemas.review import ReviewCreate, ReviewProgressResponse
from app.schemas.finding import FindingListResponse, FindingFilter, FindingStats

logger = structlog.get_logger(__name__)


class ReviewService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = ReviewRepository(db)
        self.finding_repo = FindingRepository(db)
        self.repository_repo = RepositoryRepository(db)

    async def create_review(self, data: ReviewCreate) -> Review:
        """Create a Review record and dispatch to Celery."""
        # Verify repository exists
        repository = await self.repository_repo.get_by_id(data.repository_id)
        if not repository:
            raise NotFoundException("Repository")

        review = Review(
            repository_id=data.repository_id,
            model_used=data.model,
            scope=data.scope,
            target_path=data.target_path,
            status=ReviewStatus.PENDING,
        )
        self.db.add(review)
        await self.db.commit()
        await self.db.refresh(review)

        # Dispatch Celery task
        from app.workers.tasks.analyze_repo import analyze_repository_task

        task = analyze_repository_task.apply_async(
            args=[str(review.id)],
            queue="analysis",
        )
        review.celery_task_id = task.id
        await self.db.commit()

        await self.repo.add_history_event(review.id, "created", "Review queued for analysis")
        logger.info("Review created", review_id=str(review.id), task_id=task.id)
        return review

    async def get_by_id(self, review_id: UUID) -> Review:
        review = await self.repo.get_by_id(review_id)
        if not review:
            raise NotFoundException("Review")
        return review

    async def get_progress(self, review_id: UUID) -> ReviewProgressResponse:
        review = await self.get_by_id(review_id)
        return ReviewProgressResponse(
            review_id=review.id,
            status=review.status,
            progress=review.progress,
            progress_message=review.progress_message,
            files_analyzed=review.files_analyzed,
            total_findings=review.total_findings,
        )

    async def get_findings(
        self, review_id: UUID, filter: FindingFilter
    ) -> FindingListResponse:
        findings = await self.finding_repo.get_review_findings(
            review_id=review_id,
            severity=filter.severity,
            category=filter.category,
            file_path=filter.file_path,
            skip=(filter.page - 1) * filter.size,
            limit=filter.size,
        )
        total = await self.finding_repo.count_review_findings(review_id)
        severity_stats = await self.finding_repo.get_severity_stats(review_id)
        category_stats = await self.finding_repo.get_category_stats(review_id)

        stats = FindingStats(
            total=total,
            by_severity=severity_stats,
            by_category=category_stats,
            critical=severity_stats.get("critical", 0),
            high=severity_stats.get("high", 0),
            medium=severity_stats.get("medium", 0),
            low=severity_stats.get("low", 0),
        )

        from app.schemas.finding import FindingResponse
        return FindingListResponse(
            items=[FindingResponse.model_validate(f) for f in findings],
            total=total,
            page=filter.page,
            size=filter.size,
            stats=stats,
        )

    async def get_repo_reviews(
        self, repository_id: UUID, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        return await self.repo.get_repo_reviews(repository_id, skip=skip, limit=limit)

    async def get_user_reviews(
        self, user_id: UUID, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        return await self.repo.get_user_reviews(user_id, skip=skip, limit=limit)

    async def cancel_review(self, review_id: UUID) -> Review:
        review = await self.get_by_id(review_id)
        if review.status in (ReviewStatus.COMPLETED, ReviewStatus.FAILED, ReviewStatus.CANCELLED):
            return review

        # Revoke Celery task
        if review.celery_task_id:
            from app.workers.celery_app import celery_app
            celery_app.control.revoke(review.celery_task_id, terminate=True)

        review.status = ReviewStatus.CANCELLED
        await self.db.commit()
        await self.repo.add_history_event(review_id, "cancelled", "Review cancelled by user")
        return review

    async def get_report_data(self, review_id: UUID) -> dict:
        """Assemble all data needed for report generation."""
        review = await self.get_by_id(review_id)
        repository = await self.repository_repo.get_by_id(review.repository_id)
        findings = await self.finding_repo.get_review_findings(review_id, limit=10000)
        severity_stats = await self.finding_repo.get_severity_stats(review_id)

        return {
            "review_id": str(review_id),
            "repository_name": repository.name if repository else "Unknown",
            "model_used": review.model_used,
            "review_date": review.completed_at.strftime("%Y-%m-%d %H:%M UTC") if review.completed_at else "N/A",
            "overall_score": review.overall_score or 0,
            "scores": {
                "security": review.security_score or 0,
                "performance": review.performance_score or 0,
                "architecture": review.architecture_score or 0,
                "maintainability": review.maintainability_score or 0,
                "complexity": review.complexity_score or 0,
                "documentation": review.documentation_score or 0,
            },
            "summary": review.summary or "",
            "findings": [
                {
                    "severity": f.severity,
                    "category": f.category,
                    "title": f.title,
                    "description": f.description,
                    "why_problem": f.why_problem,
                    "suggestion": f.suggestion,
                    "code_example": f.code_example,
                    "file_path": f.file_path,
                    "line_start": f.line_start,
                    "line_end": f.line_end,
                    "confidence": f.confidence,
                }
                for f in findings
            ],
            "stats": severity_stats,
            "recommendations": [],
        }
