from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.dependencies import DBSession, CurrentUser
from app.schemas.auth import TokenResponse, UserLogin, UserRegister, UserResponse, RefreshRequest
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=201)
async def register(data: UserRegister, db: DBSession):
    """Register a new user account."""
    svc = AuthService(db)
    user = await svc.register(data)
    return user


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: DBSession):
    """Login and receive JWT access + refresh tokens."""
    svc = AuthService(db)
    return await svc.login(data.email, data.password)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(data: RefreshRequest, db: DBSession):
    """Refresh access token using a valid refresh token."""
    svc = AuthService(db)
    return await svc.refresh(data.refresh_token)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser):
    """Get current authenticated user profile."""
    return current_user
