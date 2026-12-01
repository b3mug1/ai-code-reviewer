from __future__ import annotations

"""
Main Celery task: analyze an entire (or partial) repository.
Parallel file analysis: up to settings.ANALYSIS_CONCURRENCY files are analyzed
concurrently via asyncio.gather, each behind a semaphore.
"""

import asyncio
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import UUID

import structlog
from celery import Task
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.workers.celery_app import celery_app
from app.core.config import settings

logger = structlog.get_logger(__name__)


def _run_sync(coro):
    """Run an async coroutine from synchronous Celery task."""
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


@celery_app.task(
    bind=True,
    name="app.workers.tasks.analyze_repo.analyze_repository_task",
    max_retries=3,
    default_retry_delay=60,
    acks_late=True,
)
def analyze_repository_task(self: Task, review_id: str) -> dict:
    """Celery entry point — delegates to async implementation."""
    return _run_sync(_analyze_repository_async(self, review_id))


# ---------------------------------------------------------------------------
# Single-file analysis (AI provider call, no DB access)
# ---------------------------------------------------------------------------

async def _run_single_file_analysis(
    semaphore: asyncio.Semaphore,
    scanned_file,
    repository_root: str,
    ai_client,
    model: str,
) -> tuple:
    """
    Call the AI provider for one file and return (scanned_file, findings, scores, ai_data).
    All DB writes are deferred to the caller so the session stays safe.
    """
    from app.ai.chunker import chunk_code, should_chunk
    from app.ai.prompts import build_file_prompt, build_chunk_prompt, SYSTEM_PROMPT
    from app.ai.parser import parse_file_review, parse_chunk_review
    from app.utils.file_scanner import read_file_content, safe_repository_file

    async with semaphore:
        try:
            content = await asyncio.to_thread(
                read_file_content,
                safe_repository_file(repository_root, scanned_file.path),
            )
        except Exception as exc:
            logger.warning("Cannot read file", file=scanned_file.path, error=str(exc))
            return scanned_file, [], {}, []

        findings: list[dict] = []
        scores: dict = {}
        ai_data: list[dict] = []

        try:
            if should_chunk(content):
                chunks = chunk_code(content)
                for chunk in chunks:
                    prompt = build_chunk_prompt(
                        code=chunk.content,
                        file_path=scanned_file.path,
                        language=scanned_file.language or "unknown",
                        start_line=chunk.start_line,
                        end_line=chunk.end_line,
                        chunk_index=chunk.chunk_index,
                        total_chunks=chunk.total_chunks,
                    )
                    try:
                        meta = await ai_client.generate_with_meta(
                            model=model,
                            prompt=f"{SYSTEM_PROMPT}\n\n{prompt}",
                            options={"num_predict": 4096},
                        )
                        raw = meta.get("response", "")
                        chunk_findings = parse_chunk_review(raw, chunk.start_line)
                        findings.extend(chunk_findings)
                        ai_data.append({
                            "raw_prompt": prompt[:8000],
                            "raw_response": raw[:8000],
                            "prompt_tokens": meta.get("prompt_eval_count"),
                            "completion_tokens": meta.get("eval_count"),
                            "duration_ms": meta.get("_duration_ms"),
                            "chunk_index": chunk.chunk_index,
                        })
                    except Exception as e:
                        logger.warning("Chunk analysis failed", file=scanned_file.path, error=str(e))
            else:
                prompt = build_file_prompt(
                    code=content,
                    file_path=scanned_file.path,
                    language=scanned_file.language or "unknown",
                    line_count=scanned_file.line_count,
                )
                try:
                    meta = await ai_client.generate_with_meta(
                        model=model,
                        prompt=f"{SYSTEM_PROMPT}\n\n{prompt}",
                        options={"num_predict": 4096},
                    )
                    raw = meta.get("response", "")
                    parsed = parse_file_review(raw, scanned_file.path)
                    findings.extend(parsed.get("findings", []))
                    scores = parsed.get("scores", {})
                    ai_data.append({
                        "raw_prompt": prompt[:8000],
                        "raw_response": raw[:8000],
                        "prompt_tokens": meta.get("prompt_eval_count"),
                        "completion_tokens": meta.get("eval_count"),
                        "duration_ms": meta.get("_duration_ms"),
                        "chunk_index": None,
                    })
                except Exception as e:
                    logger.warning("File analysis failed", file=scanned_file.path, error=str(e))

        except Exception as exc:
            logger.error("Unexpected error in file analysis", file=scanned_file.path, error=str(exc))

        return scanned_file, findings, scores, ai_data


# ---------------------------------------------------------------------------
# Main async pipeline
# ---------------------------------------------------------------------------

async def _analyze_repository_async(task: Task, review_id: str) -> dict:
    from app.db.session import worker_session
    from app.models.review import Review, ReviewStatus
    from app.models.ai_response import AIResponse
    from app.models.finding import Finding
    from app.repositories.review_repo import ReviewRepository
    from app.repositories.repository_repo import RepositoryRepository
    from app.ai.tokenharbor_client import TokenHarborClient
    from app.utils.file_scanner import scan_repository
    from app.utils.language_detector import get_primary_language

    async with worker_session() as db:
        review_repo = ReviewRepository(db)
        repo_repo = RepositoryRepository(db)

        # Load review
        review = await review_repo.get_by_id(UUID(review_id))
        if not review:
            logger.error("Review not found", review_id=review_id)
            return {"status": "error", "message": "Review not found"}

        repository = await repo_repo.get_by_id(review.repository_id)
        if not repository or not repository.local_path:
            await _fail_review(db, review, "Repository path not found")
            return {"status": "error"}

        # A cancelled task must never be started by a late worker.
        started = await db.execute(update(Review).where(
            Review.id == review.id, Review.status == ReviewStatus.PENDING
        ).values(
            status=ReviewStatus.RUNNING, started_at=datetime.now(timezone.utc),
            progress=0, progress_message="Starting analysis...",
        ))
        await db.commit()
        if started.rowcount != 1:
            return {"status": "cancelled"}
        await db.refresh(review)
        await review_repo.add_history_event(UUID(review_id), "started", "Analysis started")

        ai_client = TokenHarborClient()

        # Health check
        if not await ai_client.check_health():
            await _fail_review(db, review, "Token Harbor is unavailable or API key is not configured")
            return {"status": "error", "message": "Token Harbor unavailable"}

        # Scan files
        try:
            scan = await asyncio.to_thread(scan_repository, repository.local_path)
        except (OSError, ValueError) as exc:
            await _fail_review(db, review, f"Repository scan failed: {exc}")
            return {"status": "error", "message": "Repository scan failed"}

        # Apply scope filter
        files_to_analyze = scan.analyzable_files
        if review.scope == "folder" and review.target_path:
            prefix = review.target_path.rstrip("/") + "/"
            files_to_analyze = [f for f in files_to_analyze if f.path.startswith(prefix)]
        elif review.scope == "file" and review.target_path:
            files_to_analyze = [f for f in files_to_analyze if f.path == review.target_path]

        total = len(files_to_analyze)
        review.progress_message = f"Analyzing {total} files in parallel..."
        await db.commit()

        if total == 0:
            await _fail_review(db, review, "No analyzable files found")
            return {"status": "error", "message": "No files to analyze"}

        # Map path → file DB object
        db_files = await repo_repo.get_files(review.repository_id)
        path_to_file = {f.path: f for f in db_files}

        # ── Parallel analysis ──────────────────────────────────────────────
        semaphore = asyncio.Semaphore(settings.ANALYSIS_CONCURRENCY)
        tasks = [
            asyncio.create_task(
                _run_single_file_analysis(semaphore, f, repository.local_path, ai_client, review.model_used)
            )
            for f in files_to_analyze
        ]

        all_scores: list[dict] = []
        all_findings: list[dict] = []
        files_done = 0
        failed_files = 0

        for coro in asyncio.as_completed(tasks):
            try:
                scanned_file, file_findings, file_scores, ai_data = await coro
                await db.refresh(review)
                if review.status == ReviewStatus.CANCELLED:
                    for pending in tasks:
                        pending.cancel()
                    await asyncio.gather(*tasks, return_exceptions=True)
                    return {"status": "cancelled"}
                db_file = path_to_file.get(scanned_file.path)
                if not ai_data:
                    failed_files += 1

                # Save AI responses
                for resp in ai_data:
                    if db_file:
                        db.add(AIResponse(
                            review_id=review.id,
                            file_id=db_file.id,
                            model=review.model_used,
                            raw_prompt=resp["raw_prompt"],
                            raw_response=resp["raw_response"],
                            prompt_tokens=resp["prompt_tokens"],
                            completion_tokens=resp["completion_tokens"],
                            duration_ms=resp["duration_ms"],
                            chunk_index=resp["chunk_index"],
                        ))

                # Save findings
                for f_data in file_findings:
                    db.add(Finding(
                        review_id=review.id,
                        file_id=db_file.id if db_file else None,
                        severity=f_data.get("severity", "info"),
                        category=f_data.get("category", "best_practice"),
                        title=f_data.get("title", "Issue")[:512],
                        description=f_data.get("description", "")[:4000],
                        why_problem=f_data.get("why_problem"),
                        suggestion=f_data.get("suggestion"),
                        code_example=f_data.get("code_example"),
                        line_start=f_data.get("line_start"),
                        line_end=f_data.get("line_end"),
                        confidence=f_data.get("confidence", 0.8),
                        file_path=scanned_file.path,
                    ))

                if db_file:
                    db_file.is_analyzed = True

                next_files_done = files_done + 1
                review.progress = int((next_files_done / total) * 90)
                review.progress_message = f"Analyzed {next_files_done}/{total} files"
                review.files_analyzed = next_files_done
                review.total_findings = len(all_findings) + len(file_findings)
                await db.commit()

                all_findings.extend(file_findings)
                if file_scores:
                    all_scores.append(file_scores)
                files_done = next_files_done

            except Exception as exc:
                logger.error("Error processing file result", error=str(exc))
                failed_files += 1
                await db.rollback()
                continue

        # ── Finalize ──────────────────────────────────────────────────────
        if failed_files:
            await _fail_review(db, review, f"{failed_files} of {total} files could not be analyzed")
            return {"status": "failed", "failed_files": failed_files}

        await db.refresh(review)
        if review.status == ReviewStatus.CANCELLED:
            return {"status": "cancelled"}
        review.progress = 95
        review.progress_message = "Computing scores..."
        await db.commit()

        agg_scores = _aggregate_scores(all_scores)
        severity_counts = _count_severities(all_findings)

        summary = (
            f"Analyzed {files_done} files. Found {len(all_findings)} issues: "
            f"{severity_counts.get('critical', 0)} critical, {severity_counts.get('high', 0)} high."
        )
        completed = await db.execute(update(Review).where(
            Review.id == review.id, Review.status == ReviewStatus.RUNNING
        ).values(
            overall_score=_compute_overall(agg_scores, severity_counts, total),
            security_score=agg_scores.get("security", 70.0),
            performance_score=agg_scores.get("performance", 70.0),
            architecture_score=agg_scores.get("architecture", 70.0),
            maintainability_score=agg_scores.get("maintainability", 70.0),
            complexity_score=agg_scores.get("complexity", 70.0),
            documentation_score=agg_scores.get("documentation", 50.0),
            status=ReviewStatus.COMPLETED, progress=100,
            progress_message="Analysis complete", completed_at=datetime.now(timezone.utc),
            summary=summary,
        ))
        await db.commit()
        if completed.rowcount != 1:
            return {"status": "cancelled"}
        await review_repo.add_history_event(
            UUID(review_id), "completed", f"Analysis completed: {len(all_findings)} findings"
        )

        logger.info("Review completed", review_id=review_id, findings=len(all_findings))
        return {"status": "completed", "findings": len(all_findings)}


async def _fail_review(db: AsyncSession, review, message: str) -> None:
    from app.models.review import ReviewStatus
    from app.models.review import Review
    await db.execute(update(Review).where(
        Review.id == review.id,
        Review.status.in_([ReviewStatus.PENDING, ReviewStatus.RUNNING]),
    ).values(
        status=ReviewStatus.FAILED, error_message=message,
        progress_message=f"Failed: {message}",
    ))
    await db.commit()


def _aggregate_scores(scores: list[dict]) -> dict:
    if not scores:
        return {k: 70.0 for k in ["security", "performance", "architecture", "maintainability", "complexity", "documentation"]}
    keys = ["security", "performance", "architecture", "maintainability", "complexity", "documentation"]
    result = {}
    for k in keys:
        values = [s[k] for s in scores if k in s and s[k] is not None]
        result[k] = sum(values) / len(values) if values else 70.0
    return result


def _count_severities(findings: list[dict]) -> dict:
    counts: dict[str, int] = {}
    for f in findings:
        sev = f.get("severity", "info")
        counts[sev] = counts.get(sev, 0) + 1
    return counts


def _compute_overall(scores: dict, severity_counts: dict, total_files: int) -> float:
    base = sum(scores.values()) / len(scores) if scores else 70.0
    critical = severity_counts.get("critical", 0)
    high = severity_counts.get("high", 0)
    penalty = min(30.0, critical * 3.0 + high * 1.0)
    return max(0.0, min(100.0, base - penalty))
