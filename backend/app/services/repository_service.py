from __future__ import annotations

import uuid
from pathlib import Path
from typing import Optional
from uuid import UUID

import structlog
from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import ForbiddenException, NotFoundException, FileTooLargeException
from app.models.file import RepositoryFile
from app.models.folder import Folder
from app.models.repository import Repository, SourceType
from app.repositories.repository_repo import RepositoryRepository
from app.schemas.repository import FileTreeNode, FileContentResponse, RepositoryCreateGitHub
from app.utils.file_scanner import scan_repository, read_file_content
from app.utils.github_handler import clone_repo, parse_github_url
from app.utils.language_detector import get_language_stats
from app.utils.zip_handler import safe_extract, validate_zip

logger = structlog.get_logger(__name__)


class RepositoryService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = RepositoryRepository(db)

    async def create_from_zip(
        self,
        project_id: UUID,
        name: str,
        upload: UploadFile,
    ) -> Repository:
        """Accept a ZIP upload, extract it, scan files, and store metadata."""
        # Size check
        content = await upload.read()
        if len(content) > settings.max_upload_size_bytes:
            raise FileTooLargeException(settings.MAX_UPLOAD_SIZE_MB)

        # Save upload
        upload_id = str(uuid.uuid4())
        upload_dir = settings.UPLOAD_DIR / upload_id
        upload_dir.mkdir(parents=True, exist_ok=True)
        zip_path = upload_dir / "upload.zip"
        zip_path.write_bytes(content)

        # Validate & extract
        validate_zip(zip_path)
        extracted_dir = safe_extract(zip_path, upload_dir / "extracted")
        zip_path.unlink(missing_ok=True)

        return await self._index_repository(
            project_id=project_id,
            name=name,
            source_type=SourceType.ZIP,
            local_path=str(extracted_dir),
            original_filename=upload.filename,
        )

    async def create_from_github(
        self,
        project_id: UUID,
        data: RepositoryCreateGitHub,
    ) -> Repository:
        """Clone/download a GitHub repo and index it."""
        owner, repo_name = parse_github_url(data.github_url)
        dest = settings.UPLOAD_DIR / f"github_{owner}_{repo_name}_{uuid.uuid4().hex[:8]}"

        local_path = await clone_repo(
            url=data.github_url,
            branch=data.github_branch or "main",
            dest_dir=dest,
            token=settings.GITHUB_TOKEN or None,
        )

        return await self._index_repository(
            project_id=project_id,
            name=data.name,
            source_type=SourceType.GITHUB,
            local_path=str(local_path),
            github_url=data.github_url,
            github_branch=data.github_branch,
        )

    async def _index_repository(
        self,
        project_id: UUID,
        name: str,
        source_type: str,
        local_path: str,
        github_url: Optional[str] = None,
        github_branch: Optional[str] = None,
        original_filename: Optional[str] = None,
    ) -> Repository:
        """Scan files and create all DB records."""
        scan = scan_repository(local_path)
        lang_stats = get_language_stats([f.path for f in scan.files])

        repository = Repository(
            project_id=project_id,
            name=name,
            source_type=source_type,
            github_url=github_url,
            github_branch=github_branch,
            local_path=local_path,
            original_filename=original_filename,
            language_stats=lang_stats,
            total_files=scan.total_files,
            total_size_bytes=scan.total_size_bytes,
        )
        self.db.add(repository)
        await self.db.flush()  # get the ID without committing yet

        # Index folders
        folder_map: dict[str, Folder] = {}
        for f in scan.files:
            parts = Path(f.path).parts[:-1]  # directories only
            cumulative = ""
            parent_id = None
            for part in parts:
                cumulative = f"{cumulative}/{part}".lstrip("/")
                if cumulative not in folder_map:
                    folder = Folder(
                        repository_id=repository.id,
                        parent_id=parent_id,
                        path=cumulative,
                        name=part,
                    )
                    self.db.add(folder)
                    await self.db.flush()
                    folder_map[cumulative] = folder
                parent_id = folder_map[cumulative].id

        # Index files
        for scanned in scan.files:
            folder_path = str(Path(scanned.path).parent).replace("\\", "/")
            if folder_path == ".":
                folder_path = ""

            folder_obj = folder_map.get(folder_path)
            repo_file = RepositoryFile(
                repository_id=repository.id,
                folder_id=folder_obj.id if folder_obj else None,
                path=scanned.path,
                name=scanned.name,
                extension=scanned.extension,
                language=scanned.language,
                size_bytes=scanned.size_bytes,
                line_count=scanned.line_count,
                content_hash=scanned.content_hash,
            )
            self.db.add(repo_file)

        await self.db.commit()
        await self.db.refresh(repository)
        logger.info("Repository indexed", id=str(repository.id), files=scan.total_files)
        return repository

    async def get_list(self, project_id: UUID, skip: int = 0, limit: int = 100) -> list[Repository]:
        return await self.repo.get_project_repos(project_id, skip=skip, limit=limit)

    async def get_by_id(self, repo_id: UUID) -> Repository:
        repo = await self.repo.get_by_id(repo_id)
        if not repo:
            raise NotFoundException("Repository")
        return repo

    async def get_file_tree(self, repo_id: UUID) -> list[FileTreeNode]:
        """Build the VSCode-like file tree."""
        files = await self.repo.get_files(repo_id)
        folders = await self.repo.get_folders(repo_id)

        # Build folder nodes
        folder_nodes: dict[str, FileTreeNode] = {}
        for folder in sorted(folders, key=lambda f: f.path):
            node = FileTreeNode(
                id=str(folder.id),
                name=folder.name,
                path=folder.path,
                type="folder",
                children=[],
            )
            folder_nodes[folder.path] = node

        root_nodes: list[FileTreeNode] = []

        # Build file nodes and attach to folders
        for f in files:
            file_node = FileTreeNode(
                id=str(f.id),
                name=f.name,
                path=f.path,
                type="file",
                language=f.language,
                size_bytes=f.size_bytes,
                line_count=f.line_count,
            )
            parent_path = str(Path(f.path).parent).replace("\\", "/")
            if parent_path == ".":
                root_nodes.append(file_node)
            elif parent_path in folder_nodes:
                if folder_nodes[parent_path].children is None:
                    folder_nodes[parent_path].children = []
                folder_nodes[parent_path].children.append(file_node)  # type: ignore

        # Nest folders
        for folder in sorted(folders, key=lambda f: f.path):
            node = folder_nodes[folder.path]
            parent_path = str(Path(folder.path).parent).replace("\\", "/")
            if parent_path == "." or parent_path == folder.path:
                root_nodes.insert(0, node)
            elif parent_path in folder_nodes:
                if folder_nodes[parent_path].children is None:
                    folder_nodes[parent_path].children = []
                folder_nodes[parent_path].children.insert(0, node)  # type: ignore

        return root_nodes

    async def get_file_content(self, repo_id: UUID, file_id: UUID) -> FileContentResponse:
        from sqlalchemy import select
        from app.models.file import RepositoryFile

        result = await self.db.execute(
            select(RepositoryFile).where(
                RepositoryFile.id == file_id,
                RepositoryFile.repository_id == repo_id,
            )
        )
        file = result.scalar_one_or_none()
        if not file:
            raise NotFoundException("File")

        repo = await self.get_by_id(repo_id)
        abs_path = Path(repo.local_path) / file.path
        content = read_file_content(abs_path)

        return FileContentResponse(
            id=file.id,
            path=file.path,
            name=file.name,
            language=file.language,
            content=content,
            line_count=file.line_count or content.count("\n") + 1,
            size_bytes=file.size_bytes,
        )

    async def delete(self, repo_id: UUID) -> None:
        import shutil
        repo = await self.get_by_id(repo_id)
        if repo.local_path and Path(repo.local_path).exists():
            shutil.rmtree(repo.local_path, ignore_errors=True)
        await self.repo.delete(repo)
