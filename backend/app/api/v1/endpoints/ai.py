from __future__ import annotations

from fastapi import APIRouter

from app.core.dependencies import CurrentUser
from app.schemas.ai import AIProviderStatus
from app.services.ai_service import AIService

router = APIRouter(prefix="/ai", tags=["AI provider"])


@router.get("/status", response_model=AIProviderStatus)
async def get_ai_status(current_user: CurrentUser):
    """Check Token Harbor availability and list models available to the configured key."""
    return await AIService().get_status()


@router.get("/models", response_model=list)
async def list_models(current_user: CurrentUser):
    """List models available to the configured Token Harbor API key."""
    return await AIService().list_models()
