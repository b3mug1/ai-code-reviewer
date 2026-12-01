from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import UUID
from uuid import uuid4

from redis.asyncio import Redis

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.core.config import settings
from app.models.settings import UserSettings
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import TokenResponse, UserRegister


class AuthService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.user_repo = UserRepository(db)

    async def register(self, data: UserRegister) -> User:
        if await self.user_repo.email_exists(data.email):
            raise ConflictException(f"Email {data.email} is already registered")

        user = User(
            email=data.email,
            hashed_password=get_password_hash(data.password),
            full_name=data.full_name,
        )
        user = await self.user_repo.create(user)

        # Create default settings
        settings_obj = UserSettings(user_id=user.id)
        self.db.add(settings_obj)
        await self.db.commit()

        return user

    async def login(self, email: str, password: str) -> TokenResponse:
        user = await self.user_repo.get_by_email(email)
        if not user or not verify_password(password, user.hashed_password):
            raise UnauthorizedException("Invalid email or password")
        if not user.is_active:
            raise UnauthorizedException("Account is deactivated")

        # Update last_login
        user.last_login = datetime.now(timezone.utc)
        await self.user_repo.save(user)

        return await self._build_tokens(user)

    async def refresh(self, refresh_token: str) -> TokenResponse:
        from jwt.exceptions import PyJWTError

        try:
            payload = decode_token(refresh_token)
            if payload.get("type") != "refresh":
                raise UnauthorizedException("Invalid refresh token")
            user_id = payload.get("sub")
            token_id = payload.get("jti")
            if not user_id or not token_id:
                raise UnauthorizedException("Invalid refresh token")
            user_uuid = UUID(user_id)
            UUID(token_id)
        except (PyJWTError, ValueError, TypeError):
            raise UnauthorizedException("Invalid or expired refresh token")

        redis = _get_redis()
        stored_user = await redis.getdel(f"refresh:{token_id}")
        if stored_user is None or stored_user.decode() != user_id:
            raise UnauthorizedException("Refresh token has already been used or revoked")

        user = await self.user_repo.get_by_id(user_uuid)
        if not user or not user.is_active:
            raise UnauthorizedException("User not found")

        return await self._build_tokens(user)

    async def logout(self, refresh_token: str) -> None:
        from jwt.exceptions import PyJWTError
        try:
            payload = decode_token(refresh_token)
            if payload.get("type") != "refresh" or not payload.get("jti"):
                return
        except PyJWTError:
            return
        redis = _get_redis()
        await redis.delete(f"refresh:{payload['jti']}")

    async def _build_tokens(self, user: User) -> TokenResponse:
        access_token = create_access_token(data={"sub": str(user.id), "jti": str(uuid4())})
        token_id = str(uuid4())
        refresh_token = create_refresh_token(data={"sub": str(user.id), "jti": token_id})
        redis = _get_redis()
        await redis.setex(
            f"refresh:{token_id}", settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
            str(user.id),
        )
        return TokenResponse(access_token=access_token, refresh_token=refresh_token)


_redis_client: Redis | None = None


def _get_redis() -> Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = Redis.from_url(settings.REDIS_URL)
    return _redis_client
