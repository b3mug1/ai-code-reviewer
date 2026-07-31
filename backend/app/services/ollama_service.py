from __future__ import annotations

from typing import Optional

from app.ai.ollama_client import OllamaClient, ollama_client
from app.core.config import settings
from app.schemas.ollama import OllamaStatusResponse


class OllamaService:
    def __init__(self, base_url: Optional[str] = None) -> None:
        self.client = OllamaClient(base_url=base_url) if base_url else ollama_client

    async def get_status(self, base_url: Optional[str] = None) -> OllamaStatusResponse:
        return await self.client.get_status(base_url)

    async def list_models(self) -> list:
        return await self.client.list_models()
