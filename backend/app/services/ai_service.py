from __future__ import annotations

from app.ai.tokenharbor_client import tokenharbor_client
from app.core.config import settings
from app.schemas.ai import AIProviderStatus


class AIService:
    def __init__(self) -> None:
        self.client = tokenharbor_client

    async def get_status(self) -> AIProviderStatus:
        status = await self.client.get_status()
        status.models = [m for m in status.models if m.name in settings.TOKENHARBOR_ALLOWED_MODELS]
        status.available = status.available and bool(status.models)
        if not status.available and not status.error:
            status.error = "No allowed Token Harbor models are available."
        return status

    async def list_models(self) -> list:
        return [m for m in await self.client.list_models() if m.name in settings.TOKENHARBOR_ALLOWED_MODELS]
