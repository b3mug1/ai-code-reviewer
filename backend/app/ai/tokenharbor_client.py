from __future__ import annotations

import time
from typing import Any, Optional

import httpx
import structlog

from app.core.config import settings
from app.core.exceptions import AIProviderUnavailableException
from app.schemas.ai import AIModel, AIProviderStatus

logger = structlog.get_logger(__name__)


class TokenHarborClient:
    """Async client for Token Harbor's OpenAI-compatible API."""

    def __init__(self) -> None:
        self.base_url = settings.TOKENHARBOR_BASE_URL.rstrip("/") + "/"
        self.api_key = (settings.TOKENHARBOR_API_KEY or "").strip()
        self.timeout = settings.TOKENHARBOR_TIMEOUT

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=httpx.Timeout(self.timeout, connect=10.0),
            headers={"Authorization": f"Bearer {self.api_key}"} if self.api_key else {},
        )

    async def list_models(self) -> list[AIModel]:
        if not self.api_key:
            return []
        try:
            async with self._client() as client:
                response = await client.get("models")
                response.raise_for_status()
                return [AIModel(name=item["id"]) for item in response.json().get("data", []) if item.get("id")]
        except httpx.HTTPStatusError as exc:
            logger.warning("Token Harbor model listing failed", status=exc.response.status_code)
            return []
        except httpx.HTTPError as exc:
            logger.warning("Token Harbor model listing failed", error=str(exc))
            return []

    async def check_health(self) -> bool:
        return bool(self.api_key) and bool(await self.list_models())

    async def get_status(self) -> AIProviderStatus:
        if not self.api_key:
            return AIProviderStatus(available=False, default_model=settings.TOKENHARBOR_DEFAULT_MODEL, error="TOKENHARBOR_API_KEY is not configured on the server.")
        models = await self.list_models()
        if not models:
            return AIProviderStatus(available=False, default_model=settings.TOKENHARBOR_DEFAULT_MODEL, error="Could not load models from Token Harbor. Check the API key and connection.")
        return AIProviderStatus(available=True, default_model=settings.TOKENHARBOR_DEFAULT_MODEL, models=models)

    async def generate(
        self,
        model: str,
        prompt: str,
        stream: bool = False,
        options: Optional[dict[str, Any]] = None,
    ) -> str:
        result = await self.generate_with_meta(model=model, prompt=prompt, options=options)
        return result["response"]

    async def generate_with_meta(
        self,
        model: str,
        prompt: str,
        options: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        if not self.api_key:
            raise AIProviderUnavailableException(detail="TOKENHARBOR_API_KEY is not configured on the server.")

        payload: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "stream": False,
        }
        if options and options.get("num_predict"):
            payload["max_tokens"] = options["num_predict"]

        try:
            async with self._client() as client:
                start = time.monotonic()
                response = await client.post("chat/completions", json=payload)
                response.raise_for_status()
                data = response.json()
                elapsed_ms = int((time.monotonic() - start) * 1000)
                text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
                usage = data.get("usage") or {}
                return {
                    "response": text if isinstance(text, str) else "",
                    "prompt_eval_count": usage.get("prompt_tokens"),
                    "eval_count": usage.get("completion_tokens"),
                    "_duration_ms": elapsed_ms,
                }
        except httpx.TimeoutException as exc:
            raise AIProviderUnavailableException(detail="Token Harbor request timed out") from exc
        except httpx.HTTPStatusError as exc:
            logger.error("Token Harbor completion failed", status=exc.response.status_code, model=model)
            raise AIProviderUnavailableException(detail=f"Token Harbor returned HTTP {exc.response.status_code}") from exc
        except httpx.HTTPError as exc:
            logger.error("Token Harbor request failed", error=str(exc), model=model)
            raise AIProviderUnavailableException(detail="Could not reach Token Harbor") from exc


tokenharbor_client = TokenHarborClient()
