from __future__ import annotations

from fastapi import APIRouter, Query

from typing import Any

from app.core.dependencies import DBSession, CurrentUser
from app.core.config import settings
from app.schemas.ollama import OllamaStatusResponse, SettingsResponse, SettingsUpdate
from app.services.ollama_service import OllamaService

router = APIRouter(prefix="/ollama", tags=["Ollama"])


@router.get("/status", response_model=OllamaStatusResponse)
async def get_ollama_status(
    current_user: CurrentUser,
    base_url: str | None = Query(default=None, description="Override Ollama base URL"),
):
    """Check Ollama availability and list installed models."""
    svc = OllamaService()
    return await svc.get_status(base_url)


@router.get("/models", response_model=list)
async def list_models(current_user: CurrentUser):
    """List all installed Ollama models."""
    svc = OllamaService()
    return await svc.list_models()


# Diagnostic helper (unauthenticated)
@router.get("/diag", response_model=dict)
async def diag_ollama():
    """Probe common Ollama base URLs from the server's environment and return status.

    Useful for diagnosing Docker vs host connectivity without requiring an auth token.
    """
    svc = OllamaService()
    candidates = [
        settings.OLLAMA_BASE_URL,
        "http://localhost:11434",
        "http://host.docker.internal:11434",
    ]
    results: dict[str, Any] = {}
    for url in candidates:
        try:
            status = await svc.get_status(url)
            results[url] = status.dict()
        except Exception as exc:  # pragma: no cover - diagnostic
            results[url] = {"available": False, "base_url": url, "error": str(exc)}
    return results
