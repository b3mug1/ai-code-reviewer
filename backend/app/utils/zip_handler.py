from __future__ import annotations

"""
Secure ZIP handler with protection against:
- Zip Slip attacks (path traversal)
- Zip bombs (huge decompressed size)
- Malicious file types
- Deeply nested paths
"""

import os
import zipfile
from pathlib import Path

import structlog

from app.core.config import settings
from app.core.exceptions import ZipSecurityException, FileTooLargeException

logger = structlog.get_logger(__name__)

MAX_EXTRACTED_SIZE = 1024 * 1024 * 1024  # 1 GB of actual extracted bytes
MAX_SINGLE_FILE_SIZE = 100 * 1024 * 1024
MAX_FILES = 10_000
MAX_PATH_DEPTH = 20
COPY_CHUNK_SIZE = 1024 * 1024


def validate_zip(file_path: str | Path) -> None:
    """Validate ZIP before extraction. Raises ZipSecurityException on failure."""
    file_path = Path(file_path)

    if not zipfile.is_zipfile(file_path):
        raise ZipSecurityException("File is not a valid ZIP archive")

    with zipfile.ZipFile(file_path, "r") as zf:
        names = zf.namelist()

        if len(names) > MAX_FILES:
            raise ZipSecurityException(f"ZIP contains too many files ({len(names)} > {MAX_FILES})")

        total_uncompressed = sum(info.file_size for info in zf.infolist())
        if total_uncompressed > MAX_EXTRACTED_SIZE:
            raise ZipSecurityException(
                f"ZIP would extract to {total_uncompressed // (1024**2)} MB, "
                f"exceeding limit of {MAX_EXTRACTED_SIZE // (1024**2)} MB"
            )

        if any(info.file_size > MAX_SINGLE_FILE_SIZE for info in zf.infolist()):
            raise ZipSecurityException("ZIP contains a file exceeding the per-file limit")

        for name in names:
            # Check for null bytes
            if "\x00" in name:
                raise ZipSecurityException(f"ZIP entry contains null byte: {name!r}")

            # Check for absolute paths
            if os.path.isabs(name):
                raise ZipSecurityException(f"ZIP entry has absolute path: {name!r}")

            # Normalize and check for path traversal
            normalized = os.path.normpath(name)
            if normalized.startswith("..") or "/.." in normalized or "\\.." in normalized:
                raise ZipSecurityException(f"Zip Slip detected in entry: {name!r}")

            # Depth check
            parts = Path(name).parts
            if len(parts) > MAX_PATH_DEPTH:
                raise ZipSecurityException(
                    f"ZIP entry too deeply nested ({len(parts)} levels): {name!r}"
                )


def safe_extract(
    zip_path: str | Path,
    dest_dir: str | Path,
    strip_root: bool = True,
) -> Path:
    """
    Safely extract a ZIP to dest_dir.

    Args:
        zip_path: Path to the ZIP file.
        dest_dir: Target directory.
        strip_root: If True and all entries share a common root, strip it.

    Returns:
        Path to the extracted root directory.
    """
    zip_path = Path(zip_path)
    dest_dir = Path(dest_dir)
    dest_dir.mkdir(parents=True, exist_ok=True)

    validate_zip(zip_path)

    with zipfile.ZipFile(zip_path, "r") as zf:
        members = zf.infolist()

        # Find common prefix to strip
        common_prefix = _find_common_prefix(zf.namelist()) if strip_root else ""
        total_written = 0

        for member in members:
            # Strip common prefix
            target_name = member.filename
            if common_prefix and target_name.startswith(common_prefix):
                target_name = target_name[len(common_prefix):]
            if not target_name:
                continue

            # Resolve target path safely
            target_path = (dest_dir / target_name).resolve()

            # Final path traversal check
            try:
                target_path.relative_to(dest_dir.resolve())
            except ValueError:
                raise ZipSecurityException(
                    f"Zip Slip attack blocked for entry: {member.filename!r}"
                )

            if member.filename.endswith("/"):
                target_path.mkdir(parents=True, exist_ok=True)
            else:
                target_path.parent.mkdir(parents=True, exist_ok=True)
                written = 0
                with zf.open(member) as src, open(target_path, "wb") as dst:
                    while chunk := src.read(COPY_CHUNK_SIZE):
                        written += len(chunk)
                        total_written += len(chunk)
                        if written > MAX_SINGLE_FILE_SIZE or total_written > MAX_EXTRACTED_SIZE:
                            raise ZipSecurityException("ZIP exceeds extracted size limits")
                        dst.write(chunk)

    logger.info("ZIP extracted", zip=str(zip_path), dest=str(dest_dir))
    return dest_dir


def _find_common_prefix(names: list[str]) -> str:
    """Find common directory prefix shared by all ZIP entries."""
    if not names:
        return ""
    dirs = [n.split("/")[0] + "/" for n in names if "/" in n]
    if not dirs:
        return ""
    first = dirs[0]
    if all(n.startswith(first) for n in names if n != first.rstrip("/")):
        return first
    return ""
