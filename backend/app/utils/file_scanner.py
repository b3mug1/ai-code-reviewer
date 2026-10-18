from __future__ import annotations

"""
File scanner — walks a repository directory and returns
the list of files suitable for AI analysis.
"""

import hashlib
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator

from app.core.config import settings
from app.utils.language_detector import detect_language, is_analyzable


@dataclass
class ScannedFile:
    path: str            # relative path from repo root
    absolute_path: str
    name: str
    extension: str
    language: str | None
    size_bytes: int
    line_count: int
    content_hash: str
    is_analyzable: bool


@dataclass
class ScanResult:
    root: str
    files: list[ScannedFile] = field(default_factory=list)
    total_files: int = 0
    total_size_bytes: int = 0
    skipped_count: int = 0

    @property
    def analyzable_files(self) -> list[ScannedFile]:
        return [f for f in self.files if f.is_analyzable]


def _is_ignored(path: Path) -> bool:
    """Return True if any part of the path should be ignored."""
    ignored_dirs = set(settings.IGNORED_DIRS)
    ignored_exts = set(settings.IGNORED_EXTENSIONS)

    for part in path.parts:
        if part in ignored_dirs:
            return True

    if path.suffix.lower() in ignored_exts:
        return True

    return False


def _count_lines(file_path: Path) -> int:
    """Count lines in a text file, return 0 on binary/error."""
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return sum(1 for _ in f)
    except Exception:
        return 0


def _hash_file(file_path: Path) -> str:
    """SHA-256 hash of file contents."""
    h = hashlib.sha256()
    try:
        with open(file_path, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                h.update(chunk)
    except Exception:
        pass
    return h.hexdigest()


def safe_repository_file(root_path: str | Path, relative_path: str | Path) -> Path:
    """Resolve a stored path only if it is a regular file inside the repository."""
    root = Path(root_path).resolve(strict=True)
    relative = Path(relative_path)
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("File is outside the repository")
    path = root / relative
    if path.is_symlink():
        raise ValueError("Symbolic links are not allowed")
    resolved = path.resolve(strict=True)
    if not resolved.is_relative_to(root) or not resolved.is_file():
        raise ValueError("File is outside the repository")
    return resolved


def scan_repository(root_path: str | Path, max_file_size_kb: int | None = None) -> ScanResult:
    """
    Walk the repository directory and collect metadata for every file.
    """
    root = Path(root_path).resolve()
    max_bytes = (max_file_size_kb or settings.MAX_FILE_SIZE_KB) * 1024
    result = ScanResult(root=str(root))

    for dirpath, dirnames, filenames in os.walk(root):
        current = Path(dirpath)
        rel_dir = current.relative_to(root)

        # Prune ignored directories in-place to prevent descending
        dirnames[:] = [
            d for d in dirnames
            if d not in settings.IGNORED_DIRS
            and not d.startswith(".")
            and not (current / d).is_symlink()
        ]

        for filename in filenames:
            abs_path = current / filename
            rel_path = rel_dir / filename

            if _is_ignored(rel_path):
                result.skipped_count += 1
                continue

            try:
                abs_path = safe_repository_file(root, rel_path)
                size = abs_path.stat().st_size
            except (OSError, ValueError):
                result.skipped_count += 1
                continue

            result.total_files += 1
            result.total_size_bytes += size
            if result.total_files > settings.MAX_REPOSITORY_FILES:
                raise ValueError("Repository contains too many files")
            if result.total_size_bytes > settings.MAX_REPOSITORY_SIZE_MB * 1024 * 1024:
                raise ValueError("Repository exceeds the indexed size limit")

            lang = detect_language(str(rel_path))
            analyzable = is_analyzable(str(rel_path)) and size <= max_bytes

            scanned = ScannedFile(
                path=str(rel_path).replace("\\", "/"),
                absolute_path=str(abs_path),
                name=filename,
                extension=abs_path.suffix.lower(),
                language=lang,
                size_bytes=size,
                line_count=_count_lines(abs_path) if analyzable else 0,
                content_hash=_hash_file(abs_path),
                is_analyzable=analyzable,
            )
            result.files.append(scanned)

    return result


def read_file_content(file_path: str | Path, max_bytes: int | None = None) -> str:
    """Read file content as UTF-8 text."""
    path = Path(file_path)
    limit = max_bytes or (settings.MAX_FILE_SIZE_KB * 1024 * 10)  # generous for reading
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        return f.read(limit)
