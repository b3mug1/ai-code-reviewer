from __future__ import annotations

from fastapi import APIRouter, Depends, Request, Response

from app.core.dependencies import DBSession, CurrentUser
from app.schemas.auth import AccessTokenResponse, UserLogin, UserRegister, UserResponse
from app.services.auth_service import AuthService
from app.core.rate_limit import limiter
from app.core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key="refresh_token", value=token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        httponly=True, secure=settings.APP_ENV == "production",
        samesite="strict", path="/api/v1/auth",
    )


@router.post("/register", response_model=UserResponse, status_code=201)
@limiter.limit("5/minute")
async def register(request: Request, data: UserRegister, db: DBSession):
    """Register a new user account."""
    svc = AuthService(db)
    user = await svc.register(data)
    return user


@router.post("/login", response_model=AccessTokenResponse)
@limiter.limit("5/minute")
async def login(request: Request, response: Response, data: UserLogin, db: DBSession):
    """Login with an access token and an HttpOnly refresh cookie."""
    svc = AuthService(db)
    tokens = await svc.login(data.email, data.password)
    _set_refresh_cookie(response, tokens.refresh_token)
    return AccessTokenResponse(access_token=tokens.access_token)


@router.post("/refresh", response_model=AccessTokenResponse)
@limiter.limit("10/minute")
async def refresh(request: Request, response: Response, db: DBSession):
    """Rotate the refresh cookie and issue a new access token."""
    from app.core.exceptions import UnauthorizedException
    token = request.cookies.get("refresh_token")
    if not token:
        raise UnauthorizedException("Missing refresh token")
    svc = AuthService(db)
    tokens = await svc.refresh(token)
    _set_refresh_cookie(response, tokens.refresh_token)
    return AccessTokenResponse(access_token=tokens.access_token)


@router.post("/logout", status_code=204)
async def logout(request: Request, response: Response, db: DBSession):
    """Revoke the active refresh token."""
    token = request.cookies.get("refresh_token")
    if token:
        await AuthService(db).logout(token)
    response.delete_cookie(
        key="refresh_token",
        path="/api/v1/auth",
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="strict",
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser):
    """Get current authenticated user profile."""
    return current_user
