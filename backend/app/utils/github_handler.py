from __future__ import annotations

"""
GitHub repository handler.
Supports cloning public repos and private repos via token.
Also supports GitHub API for downloading without git.
"""

import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Optional

import httpx
import structlog

from app.core.config import settings
from app.core.exceptions import AppException

logger = structlog.get_logger(__name__)

GITHUB_URL_PATTERN = re.compile(
    r"^https?://github\.com/([^/]+)/([^/]+?)(?:\.git)?/?$"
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

    zip_url = f"https://api.github.com/repos/{owner}/{repo}/zipball/{branch}"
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
                resp.raise_for_status()

                zip_path = dest_dir / "repo.zip"
                with open(zip_path, "wb") as f:
                    async for chunk in resp.aiter_bytes(chunk_size=8192):
                        f.write(chunk)

    except httpx.ConnectError:
        raise AppException("Cannot connect to GitHub. Check internet connection.", status_code=503)

    # Extract
    extracted = safe_extract(zip_path, dest_dir / "extracted", strip_root=True)
    zip_path.unlink(missing_ok=True)

    logger.info("GitHub repo extracted", owner=owner, repo=repo, dest=str(extracted))
    return extracted


async def clone_repo(
    url: str,
    branch: str = "main",
    dest_dir: Path | None = None,
    token: Optional[str] = None,
) -> Path:
    """
    Clone a GitHub repository using git (requires git binary in container).
    Falls back to API download if git is not available.
    """
    owner, repo = parse_github_url(url)

    if dest_dir is None:
        dest_dir = settings.UPLOAD_DIR / f"github_{owner}_{repo}"

    # Try git first
    git_available = shutil.which("git") is not None
    if not git_available:
        logger.warning("git binary not found, falling back to API download")
        return await download_repo_via_api(owner, repo, branch, dest_dir, token)

    # Inject token into URL for private repos
    clone_url = url
    if token:
        clone_url = url.replace("https://", f"https://oauth2:{token}@")

    dest_dir.mkdir(parents=True, exist_ok=True)
    clone_target = dest_dir / "repo"

    if clone_target.exists():
        shutil.rmtree(clone_target)

    try:
        result = subprocess.run(
            ["git", "clone", "--depth=1", f"--branch={branch}", clone_url, str(clone_target)],
            capture_output=True,
            text=True,
            timeout=120,
        )
        if result.returncode != 0:
            # Try without specifying branch (use default)
            result = subprocess.run(
                ["git", "clone", "--depth=1", clone_url, str(clone_target)],
                capture_output=True,
                text=True,
                timeout=120,
            )
            if result.returncode != 0:
                raise AppException(
                    f"Git clone failed: {result.stderr[:500]}",
                    status_code=400,
                )
    except subprocess.TimeoutExpired:
        raise AppException("Git clone timed out (120s)", status_code=408)

    logger.info("Repository cloned", url=url, dest=str(clone_target))
    return clone_target
