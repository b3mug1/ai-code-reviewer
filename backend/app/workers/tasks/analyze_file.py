from __future__ import annotations

"""Single-file analysis task (used for on-demand file reviews)."""

import asyncio
from uuid import UUID

from app.workers.celery_app import celery_app


@celery_app.task(name="app.workers.tasks.analyze_file.analyze_single_file_task", bind=True)
def analyze_single_file_task(self, review_id: str, file_path: str) -> dict:
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_run(self, review_id, file_path))
    finally:
        loop.close()


async def _run(task, review_id: str, file_path: str) -> dict:
    """Analyze a single file and store findings."""
    from app.db.session import worker_session
    from app.models.finding import Finding
    from app.repositories.review_repo import ReviewRepository
    from app.repositories.repository_repo import RepositoryRepository
    from app.ai.tokenharbor_client import TokenHarborClient
    from app.ai.chunker import chunk_code, should_chunk
    from app.ai.prompts import build_file_prompt, build_chunk_prompt, SYSTEM_PROMPT
    from app.ai.parser import parse_file_review, parse_chunk_review
    from app.utils.file_scanner import read_file_content, safe_repository_file
    from app.utils.language_detector import detect_language

    async with worker_session() as db:
        review_repo = ReviewRepository(db)
        repo_repo = RepositoryRepository(db)
        ai_client = TokenHarborClient()

        review = await review_repo.get_by_id(UUID(review_id))
        if not review:
            return {"error": "Review not found"}

        repository = await repo_repo.get_by_id(review.repository_id)
        if not repository:
            return {"error": "Repository not found"}

        try:
            abs_path = safe_repository_file(repository.local_path, file_path)
        except (OSError, ValueError):
            return {"error": f"File not found: {file_path}"}

        db_file = await repo_repo.get_file_by_path(repository.id, file_path)
        content = await asyncio.to_thread(read_file_content, abs_path)
        language = detect_language(file_path) or "unknown"

        findings_data: list[dict] = []

        if should_chunk(content):
            chunks = chunk_code(content)
            for chunk in chunks:
                prompt = build_chunk_prompt(
                    code=chunk.content,
                    file_path=file_path,
                    language=language,
                    start_line=chunk.start_line,
                    end_line=chunk.end_line,
                    chunk_index=chunk.chunk_index,
                    total_chunks=chunk.total_chunks,
                )
                raw = await ai_client.generate(
                    model=review.model_used,
                    prompt=f"{SYSTEM_PROMPT}\n\n{prompt}",
                )
                findings_data.extend(parse_chunk_review(raw, chunk.start_line))
        else:
            prompt = build_file_prompt(
                code=content,
                file_path=file_path,
                language=language,
                line_count=content.count("\n") + 1,
            )
            raw = await ai_client.generate(
                model=review.model_used,
                prompt=f"{SYSTEM_PROMPT}\n\n{prompt}",
            )
            parsed = parse_file_review(raw, file_path)
            findings_data = parsed.get("findings", [])

        # Persist
        for f_data in findings_data:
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
                file_path=file_path,
            ))

        review.total_findings = (review.total_findings or 0) + len(findings_data)
        await db.commit()
        return {"file": file_path, "findings": len(findings_data)}
