from __future__ import annotations

from fastapi import APIRouter, Query

from app.core.dependencies import DBSession, CurrentUser
from app.repositories.finding_repo import FindingRepository
from app.repositories.repository_repo import RepositoryRepository
from app.schemas.ai import SearchRequest, SearchResponse, SearchResult

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("", response_model=SearchResponse)
async def global_search(
    current_user: CurrentUser,
    db: DBSession,
    q: str = Query(..., min_length=1, max_length=255, description="Search query"),
    scope: list[str] | None = Query(default=None),
    severity: list[str] | None = Query(default=None),
    category: list[str] | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
):
    """Global search across repositories, files, and findings."""
    results: list[SearchResult] = []
    total_count = 0
    skip = (page - 1) * size
    escaped_q = FindingRepository._escape_like(q)

    search_scope = scope or ["repositories", "findings", "files"]

    # Search repositories
    if "repositories" in search_scope:
        from sqlalchemy import func, select
        from app.models.repository import Repository
        from app.models.project import Project

        repo_where = (
            Project.owner_id == current_user.id,
            Repository.name.ilike(f"%{escaped_q}%", escape="\\"),
        )
        total_count += await db.scalar(
            select(func.count())
            .select_from(Repository)
            .join(Project, Repository.project_id == Project.id)
            .where(*repo_where)
        ) or 0
        repo_result = await db.execute(
            select(Repository)
            .join(Project, Repository.project_id == Project.id)
            .where(*repo_where)
            .offset(skip)
            .limit(size)
        )
        for repo in repo_result.scalars().all():
            results.append(
                SearchResult(
                    type="repository",
                    id=str(repo.id),
                    title=repo.name,
                    description=f"Source: {repo.source_type} | Files: {repo.total_files}",
                    meta={"source_type": repo.source_type, "total_files": repo.total_files},
                )
            )

    # Search findings
    if "findings" in search_scope:
        finding_repo = FindingRepository(db)
        total_count += await finding_repo.count_search_findings(
            user_id=current_user.id,
            query=q,
            severity=severity,
            category=category,
        )
        findings = await finding_repo.search_findings(
            user_id=current_user.id,
            query=q,
            severity=severity,
            category=category,
            skip=skip,
            limit=size,
        )
        for f in findings:
            results.append(
                SearchResult(
                    type="finding",
                    id=str(f.id),
                    title=f.title,
                    description=f.description[:200],
                    meta={
                        "severity": f.severity,
                        "category": f.category,
                        "file_path": f.file_path,
                        "review_id": str(f.review_id),
                    },
                )
            )

    # Search files
    if "files" in search_scope:
        from sqlalchemy import func, select
        from app.models.file import RepositoryFile
        from app.models.repository import Repository
        from app.models.project import Project

        file_where = (
            Project.owner_id == current_user.id,
            RepositoryFile.path.ilike(f"%{escaped_q}%", escape="\\"),
        )
        total_count += await db.scalar(
            select(func.count())
            .select_from(RepositoryFile)
            .join(Repository, RepositoryFile.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(*file_where)
        ) or 0
        file_result = await db.execute(
            select(RepositoryFile)
            .join(Repository, RepositoryFile.repository_id == Repository.id)
            .join(Project, Repository.project_id == Project.id)
            .where(*file_where)
            .offset(skip)
            .limit(size)
        )
        for f in file_result.scalars().all():
            results.append(
                SearchResult(
                    type="file",
                    id=str(f.id),
                    title=f.name,
                    description=f.path,
                    meta={
                        "language": f.language,
                        "repository_id": str(f.repository_id),
                        "size_bytes": f.size_bytes,
                    },
                )
            )

    return SearchResponse(query=q, results=results, total=total_count)
