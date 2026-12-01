from __future__ import annotations

"""Bounded GitHub archive downloader for public and private repositories."""

import asyncio
import re
from pathlib import Path
from typing import Optional
from urllib.parse import quote

import httpx
import structlog

from app.core.config import settings
from app.core.exceptions import AppException
from app.core.exceptions import FileTooLargeException

logger = structlog.get_logger(__name__)

GITHUB_URL_PATTERN = re.compile(
    r"^https://github\.com/([A-Za-z0-9-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?/?$"
)


def parse_github_url(url: str) -> tuple[str, str]:
    """Extract (owner, repo) from a GitHub URL."""
    match = GITHUB_URL_PATTERN.match(url.strip())
    if not match:
        raise AppException(f"Invalid GitHub URL: {url}", status_code=400)
    return match.group(1), match.group(2)


async def download_repo_via_api(
    owner: str,
    repo: str,
    branch: str = "main",
    dest_dir: Path | None = None,
    token: Optional[str] = None,
) -> Path:
    """
    Download a GitHub repository as a ZIP via the GitHub API and extract it.
    No git binary required.
    """
    from app.utils.zip_handler import safe_extract

    zip_url = f"https://api.github.com/repos/{owner}/{repo}/zipball/{quote(branch, safe='')}"
    headers: dict[str, str] = {"Accept": "application/vnd.github+json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    if dest_dir is None:
        dest_dir = settings.UPLOAD_DIR / f"github_{owner}_{repo}"

    dest_dir.mkdir(parents=True, exist_ok=True)

    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=120) as client:
            logger.info("Downloading GitHub repo", url=zip_url)
            async with client.stream("GET", zip_url, headers=headers) as resp:
                if resp.status_code == 404:
                    raise AppException(
                        f"Repository {owner}/{repo} not found or branch '{branch}' does not exist",
                        status_code=404,
                    )
                if resp.status_code == 401:
                    raise AppException(
                        "GitHub authentication failed. Check your token.",
                        status_code=401,
                    )
                if resp.status_code in (403, 429):
                    raise AppException("GitHub download is rate limited or access is denied", status_code=429)
                resp.raise_for_status()

                zip_path = dest_dir / "repo.zip"
                size = 0
                f = await asyncio.to_thread(open, zip_path, "wb")
                try:
                    async for chunk in resp.aiter_bytes(chunk_size=8192):
                        size += len(chunk)
                        if size > settings.max_upload_size_bytes:
                            raise FileTooLargeException(settings.MAX_UPLOAD_SIZE_MB)
                        await asyncio.to_thread(f.write, chunk)
                finally:
                    await asyncio.to_thread(f.close)

    except httpx.ConnectError:
        raise AppException("Cannot connect to GitHub. Check internet connection.", status_code=503)

    # Extract
    extracted = await asyncio.to_thread(safe_extract, zip_path, dest_dir / "extracted", strip_root=True)
    zip_path.unlink(missing_ok=True)

    logger.info("GitHub repo extracted", owner=owner, repo=repo, dest=str(extracted))
    return extracted


async def clone_repo(
    url: str,
    branch: str = "main",
    dest_dir: Path | None = None,
    token: Optional[str] = None,
) -> Path:
    """Download a GitHub archive with explicit size and extraction limits."""
    owner, repo = parse_github_url(url)
    if dest_dir is None:
        dest_dir = settings.UPLOAD_DIR / f"github_{owner}_{repo}"
    return await download_repo_via_api(owner, repo, branch, dest_dir, token)
