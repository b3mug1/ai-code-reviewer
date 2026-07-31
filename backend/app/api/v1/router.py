from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import auth, projects, repositories, reviews, ollama, settings, search

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(projects.router)
api_router.include_router(repositories.router)
api_router.include_router(reviews.router)
api_router.include_router(ollama.router)
api_router.include_router(settings.router)
api_router.include_router(search.router)
