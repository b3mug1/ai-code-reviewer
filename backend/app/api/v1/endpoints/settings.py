from __future__ import annotations

from fastapi import APIRouter

from app.core.dependencies import DBSession, CurrentUser
from app.schemas.ai import SettingsResponse, SettingsUpdate
from app.models.settings import UserSettings
from app.core.config import settings
from app.core.exceptions import ValidationException

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("", response_model=SettingsResponse)
async def get_settings(current_user: CurrentUser, db: DBSession):
    """Get the current user's settings."""
    from sqlalchemy import select
    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == current_user.id)
    )
    settings_obj = result.scalar_one_or_none()
    if not settings_obj:
        # Create defaults
        settings_obj = UserSettings(user_id=current_user.id)
        db.add(settings_obj)
        await db.commit()
        await db.refresh(settings_obj)
    return SettingsResponse.model_validate(settings_obj)


@router.put("", response_model=SettingsResponse)
async def update_settings(data: SettingsUpdate, current_user: CurrentUser, db: DBSession):
    """Update the current user's settings."""
    from sqlalchemy import select
    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == current_user.id)
    )
    settings_obj = result.scalar_one_or_none()
    if not settings_obj:
        settings_obj = UserSettings(user_id=current_user.id)
        db.add(settings_obj)

    updates = data.model_dump(exclude_unset=True)
    if updates.get("default_model") and updates["default_model"] not in settings.TOKENHARBOR_ALLOWED_MODELS:
        raise ValidationException("Model is not enabled on this server")
    for key, value in updates.items():
        if hasattr(settings_obj, key) and value is not None:
            setattr(settings_obj, key, value)

    await db.commit()
    await db.refresh(settings_obj)
    return SettingsResponse.model_validate(settings_obj)
