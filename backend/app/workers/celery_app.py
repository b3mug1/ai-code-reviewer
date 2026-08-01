from __future__ import annotations

from celery import Celery

from app.core.config import settings
import app.models  # noqa: F401

celery_app = Celery(
    "ai_reviewer",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=[
        "app.workers.tasks.analyze_repo",
        "app.workers.tasks.analyze_file",
        "app.workers.tasks.generate_report",
    ],
)

celery_app.conf.update(
    task_serializer=settings.CELERY_TASK_SERIALIZER,
    result_serializer=settings.CELERY_RESULT_SERIALIZER,
    accept_content=settings.CELERY_ACCEPT_CONTENT,
    timezone=settings.CELERY_TIMEZONE,
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_routes={
        "app.workers.tasks.analyze_repo.*": {"queue": "analysis"},
        "app.workers.tasks.analyze_file.*": {"queue": "analysis"},
        "app.workers.tasks.generate_report.*": {"queue": "reports"},
    },
    task_default_queue="analysis",
    result_expires=86400,  # 24 hours
    task_soft_time_limit=3600,   # 1 hour
    task_time_limit=7200,        # 2 hours hard limit
)
