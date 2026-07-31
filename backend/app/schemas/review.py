from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    repository_id: UUID
    model: str = Field(min_length=1, max_length=255)
    scope: str = Field(default="full", pattern="^(full|folder|file)$")
    target_path: Optional[str] = None  # for folder/file scope


class ReviewResponse(BaseModel):
    id: UUID
    repository_id: UUID
    model_used: str
    scope: str
    target_path: Optional[str]
    status: str
    progress: int
    progress_message: Optional[str]
    overall_score: Optional[float]
    security_score: Optional[float]
    performance_score: Optional[float]
    architecture_score: Optional[float]
    maintainability_score: Optional[float]
    complexity_score: Optional[float]
    documentation_score: Optional[float]
    summary: Optional[str]
    files_analyzed: int
    total_findings: int
    error_message: Optional[str]
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class ReviewProgressResponse(BaseModel):
    review_id: UUID
    status: str
    progress: int
    progress_message: Optional[str]
    files_analyzed: int
    total_findings: int


class ScoresResponse(BaseModel):
    overall: Optional[float]
    security: Optional[float]
    performance: Optional[float]
    architecture: Optional[float]
    maintainability: Optional[float]
    complexity: Optional[float]
    documentation: Optional[float]
