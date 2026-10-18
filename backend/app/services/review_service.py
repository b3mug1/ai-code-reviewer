from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import UUID

import structlog
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func

from app.core.exceptions import NotFoundException, ValidationException, AIProviderUnavailableException, AppException, ConflictException
from app.models.review import Review, ReviewStatus, ReviewScope
from app.models.repository import Repository
from app.models.project import Project
from app.repositories.review_repo import ReviewRepository
from app.repositories.finding_repo import FindingRepository
from app.repositories.repository_repo import RepositoryRepository
from app.schemas.review import ReviewCreate, ReviewProgressResponse
from app.schemas.finding import FindingListResponse, FindingFilter, FindingStats

logger = structlog.get_logger(__name__)


class ReviewService:
    def __init__(self, db: AsyncSession, owner_id: UUID) -> None:
        self.db = db
        self.owner_id = owner_id
        self.repo = ReviewRepository(db)
        self.finding_repo = FindingRepository(db)
        self.repository_repo = RepositoryRepository(db)

    async def create_review(self, data: ReviewCreate) -> Review:
        """Create a Review record and dispatch to Celery."""
        result = await self.db.execute(select(Repository).join(Project).where(
            Repository.id == data.repository_id, Project.owner_id == self.owner_id
        ))
        repository = result.scalar_one_or_none()
        if not repository:
            raise NotFoundException("Repository")

        from app.core.config import settings
        if data.model not in settings.TOKENHARBOR_ALLOWED_MODELS:
            raise ValidationException("Model is not enabled on this server")

        owned_reviews = (select(func.count()).select_from(Review)
            .join(Repository, Review.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(Project.owner_id == self.owner_id))
        active_count = await self.db.scalar(owned_reviews.where(
            Review.status.in_([ReviewStatus.PENDING, ReviewStatus.RUNNING])
        ))
        if (active_count or 0) >= settings.MAX_ACTIVE_REVIEWS_PER_USER:
            raise AppException("Too many active reviews", status_code=429)
        daily_count = await self.db.scalar(owned_reviews.where(
            Review.created_at >= datetime.now(timezone.utc) - timedelta(days=1)
        ))
        if (daily_count or 0) >= settings.MAX_REVIEWS_PER_DAY:
            raise AppException("Daily review limit reached", status_code=429)

        from app.ai.tokenharbor_client import TokenHarborClient
        models = await TokenHarborClient().list_models()
        if not models:
            raise AIProviderUnavailableException()
        if data.model not in {model.name for model in models}:
            raise ValidationException("Model is not available for this Token Harbor account")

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

        try:
            task = analyze_repository_task.apply_async(
                args=[str(review.id)], queue="analysis",
            )
        except Exception:
            review.status = ReviewStatus.FAILED
            review.error_message = "Could not queue analysis"
            await self.db.commit()
            raise AIProviderUnavailableException(detail="Analysis queue is unavailable")
        review.celery_task_id = task.id
        await self.db.commit()

        await self.repo.add_history_event(review.id, "created", "Review queued for analysis")
        logger.info("Review created", review_id=str(review.id), task_id=task.id)
        return review

    async def get_by_id(self, review_id: UUID) -> Review:
        result = await self.db.execute(select(Review).join(Repository).join(Project).where(
            Review.id == review_id, Project.owner_id == self.owner_id
        ))
        review = result.scalar_one_or_none()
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
        await self.get_by_id(review_id)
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
        result = await self.db.execute(select(Repository.id).join(Project).where(
            Repository.id == repository_id, Project.owner_id == self.owner_id
        ))
        if result.scalar_one_or_none() is None:
            raise NotFoundException("Repository")
        return await self.repo.get_repo_reviews(repository_id, skip=skip, limit=limit)

    async def get_user_reviews(
        self, user_id: UUID, skip: int = 0, limit: int = 20
    ) -> list[Review]:
        if user_id != self.owner_id:
            raise NotFoundException("Review")
        return await self.repo.get_user_reviews(user_id, skip=skip, limit=limit)

    async def cancel_review(self, review_id: UUID) -> Review:
        review = await self.get_by_id(review_id)
        if review.status in (ReviewStatus.COMPLETED, ReviewStatus.FAILED, ReviewStatus.CANCELLED):
            return review

        changed = await self.db.execute(update(Review).where(
            Review.id == review_id,
            Review.status.in_([ReviewStatus.PENDING, ReviewStatus.RUNNING]),
        ).values(status=ReviewStatus.CANCELLED, progress_message="Cancelled by user"))
        await self.db.commit()
        await self.db.refresh(review)
        if changed.rowcount != 1:
            return review

        if review.celery_task_id:
            from app.workers.celery_app import celery_app
            celery_app.control.revoke(review.celery_task_id, terminate=False)

        await self.repo.add_history_event(review_id, "cancelled", "Review cancelled by user")
        return review

    async def get_report_data(self, review_id: UUID) -> dict:
        """Assemble all data needed for report generation."""
        review = await self.get_by_id(review_id)
        if review.status != ReviewStatus.COMPLETED:
            raise ConflictException("Report is available after the review completes")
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
