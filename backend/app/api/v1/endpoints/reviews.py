from __future__ import annotations

from pathlib import Path
import asyncio
from uuid import UUID

from fastapi import APIRouter, Query, Request
from fastapi.responses import FileResponse

from app.core.dependencies import DBSession, CurrentUser
from app.core.exceptions import NotFoundException
from app.core.config import settings
from app.schemas.finding import FindingFilter, FindingListResponse
from app.schemas.review import ReviewCreate, ReviewProgressResponse, ReviewResponse
from app.services.review_service import ReviewService
from app.utils.report_generator import save_report
from app.core.rate_limit import limiter

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewResponse, status_code=201)
@limiter.limit("10/minute")
async def create_review(request: Request, data: ReviewCreate, current_user: CurrentUser, db: DBSession):
    """Start a new AI review (dispatches Celery task)."""
    svc = ReviewService(db, current_user.id)
    review = await svc.create_review(data)
    return ReviewResponse.model_validate(review)


@router.get("", response_model=list[ReviewResponse])
async def list_reviews(
    current_user: CurrentUser,
    db: DBSession,
    repository_id: UUID | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
):
    """List reviews — optionally filtered by repository."""
    svc = ReviewService(db, current_user.id)
    skip = (page - 1) * size
    if repository_id:
        reviews = await svc.get_repo_reviews(repository_id, skip=skip, limit=size)
    else:
        reviews = await svc.get_user_reviews(current_user.id, skip=skip, limit=size)
    return [ReviewResponse.model_validate(r) for r in reviews]


@router.get("/{review_id}", response_model=ReviewResponse)
async def get_review(review_id: UUID, current_user: CurrentUser, db: DBSession):
    """Get review details including scores."""
    svc = ReviewService(db, current_user.id)
    review = await svc.get_by_id(review_id)
    return ReviewResponse.model_validate(review)


@router.get("/{review_id}/progress", response_model=ReviewProgressResponse)
async def get_progress(review_id: UUID, current_user: CurrentUser, db: DBSession):
    """Poll review progress (0-100%)."""
    svc = ReviewService(db, current_user.id)
    return await svc.get_progress(review_id)


@router.get("/{review_id}/findings", response_model=FindingListResponse)
async def get_findings(
    review_id: UUID,
    current_user: CurrentUser,
    db: DBSession,
    severity: list[str] | None = Query(default=None),
    category: list[str] | None = Query(default=None),
    file_path: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=50, ge=1, le=200),
):
    """Get findings for a review with filtering."""
    svc = ReviewService(db, current_user.id)
    filter = FindingFilter(
        severity=severity,
        category=category,
        file_path=file_path,
        page=page,
        size=size,
    )
    return await svc.get_findings(review_id, filter)


@router.post("/{review_id}/cancel", response_model=ReviewResponse)
async def cancel_review(review_id: UUID, current_user: CurrentUser, db: DBSession):
    """Cancel a running review."""
    svc = ReviewService(db, current_user.id)
    review = await svc.cancel_review(review_id)
    return ReviewResponse.model_validate(review)


@router.get("/{review_id}/report/{format}")
async def download_report(
    review_id: UUID,
    format: str,
    current_user: CurrentUser,
    db: DBSession,
):
    """Download review report in PDF, Markdown, or JSON format."""
    if format not in ("pdf", "markdown", "json"):
        raise NotFoundException("Format must be one of: pdf, markdown, json")

    svc = ReviewService(db, current_user.id)
    data = await svc.get_report_data(review_id)

    ext_map = {"pdf": "pdf", "markdown": "md", "json": "json"}
    media_map = {
        "pdf": "application/pdf",
        "markdown": "text/markdown",
        "json": "application/json",
    }

    path = await asyncio.to_thread(save_report, data, str(review_id), format=format)
    actual_ext = path.suffix.lstrip(".") or ext_map[format]
    actual_media = "text/markdown" if actual_ext == "md" else media_map[format]

    return FileResponse(
        path=str(path),
        media_type=actual_media,
        filename=f"review_{review_id}.{actual_ext}",
    )
