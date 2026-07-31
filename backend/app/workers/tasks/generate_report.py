from __future__ import annotations

"""Report generation Celery task."""

import asyncio
from uuid import UUID

from app.workers.celery_app import celery_app


@celery_app.task(name="app.workers.tasks.generate_report.generate_report_task", bind=True)
def generate_report_task(self, review_id: str, format: str = "json") -> dict:
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_run(review_id, format))
    finally:
        loop.close()


async def _run(review_id: str, format: str) -> dict:
    from app.db.session import AsyncSessionLocal
    from app.services.review_service import ReviewService
    from app.utils.report_generator import save_report

    async with AsyncSessionLocal() as db:
        svc = ReviewService(db)
        data = await svc.get_report_data(UUID(review_id))
        path = save_report(data, review_id, format=format)
        return {"path": str(path), "format": format}
