from __future__ import annotations

import asyncio
import time
from typing import Any, AsyncGenerator, Optional

import httpx
import structlog

from app.core.config import settings
from app.core.exceptions import OllamaUnavailableException
from app.schemas.ollama import OllamaModel, OllamaStatusResponse

logger = structlog.get_logger(__name__)


class OllamaClient:
    """Async HTTP client for the Ollama REST API."""

    def __init__(self, base_url: Optional[str] = None):
        self.base_url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
        self.timeout = settings.OLLAMA_TIMEOUT

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=httpx.Timeout(self.timeout, connect=10.0),
        )

    async def check_health(self) -> bool:
        """Return True if Ollama is reachable."""
        try:
            # Some Ollama deployments do not return 200 on the root path.
            # Check a known API endpoint that lists models instead.
            async with self._client() as client:
                resp = await client.get("/api/tags")
                return resp.status_code == 200
        except Exception:
            return False

    async def list_models(self) -> list[OllamaModel]:
        """List installed Ollama models."""
        try:
            async with self._client() as client:
                resp = await client.get("/api/tags")
                resp.raise_for_status()
                data = resp.json()
                return [
                    OllamaModel(
                        name=m["name"],
                        size=m.get("size"),
                        modified_at=m.get("modified_at"),
                        digest=m.get("digest"),
                    )
                    for m in data.get("models", [])
                ]
        except httpx.ConnectError:
            raise OllamaUnavailableException()
        except Exception as exc:
            logger.error("Failed to list Ollama models", error=str(exc))
            return []

    async def get_status(self, base_url: Optional[str] = None) -> OllamaStatusResponse:
        """Return full status including model list."""
        url = base_url or self.base_url
        client = OllamaClient(base_url=url)
        healthy = await client.check_health()
        if not healthy:
            return OllamaStatusResponse(
                available=False,
                base_url=url,
                error="Ollama is not installed or not running at the configured URL.",
            )
        try:
            models = await client.list_models()
            return OllamaStatusResponse(available=True, base_url=url, models=models)
        except OllamaUnavailableException:
            return OllamaStatusResponse(
                available=False,
                base_url=url,
                error="Ollama is not installed or not running at the configured URL.",
            )

    async def generate(
        self,
        model: str,
        prompt: str,
        stream: bool = False,
        options: Optional[dict[str, Any]] = None,
    ) -> str:
        """Send a generation request to Ollama and return the full response text."""
        payload: dict[str, Any] = {
            "model": model,
            "prompt": prompt,
            "stream": stream,
        }
        if options:
            payload["options"] = options

        try:
            async with self._client() as client:
                start = time.monotonic()
                resp = await client.post("/api/generate", json=payload)
                resp.raise_for_status()
                elapsed_ms = int((time.monotonic() - start) * 1000)
                data = resp.json()
                response_text = data.get("response", "")
                logger.info(
                    "Ollama generate completed",
                    model=model,
                    elapsed_ms=elapsed_ms,
                    prompt_tokens=data.get("prompt_eval_count"),
                    completion_tokens=data.get("eval_count"),
                )
                return response_text
        except httpx.ConnectError:
            raise OllamaUnavailableException()
        except httpx.TimeoutException:
            raise OllamaUnavailableException(detail="Ollama request timed out")
        except Exception as exc:
            logger.error("Ollama generate failed", error=str(exc), model=model)
            raise

    async def generate_with_meta(
        self,
        model: str,
        prompt: str,
        options: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        """Like generate() but returns full response dict including token counts."""
        payload: dict[str, Any] = {
            "model": model,
            "prompt": prompt,
            "stream": False,
        }
        if options:
            payload["options"] = options

        try:
            async with self._client() as client:
                start = time.monotonic()
                resp = await client.post("/api/generate", json=payload)
                resp.raise_for_status()
                elapsed_ms = int((time.monotonic() - start) * 1000)
                data = resp.json()
                data["_duration_ms"] = elapsed_ms
                return data
        except httpx.ConnectError:
            raise OllamaUnavailableException()


# Singleton instance
ollama_client = OllamaClient()
