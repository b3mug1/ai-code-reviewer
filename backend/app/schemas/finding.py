from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class FindingResponse(BaseModel):
    id: UUID
    review_id: UUID
    file_id: Optional[UUID]
    severity: str
    category: str
    title: str
    description: str
    why_problem: Optional[str]
    suggestion: Optional[str]
    code_example: Optional[str]
    line_start: Optional[int]
    line_end: Optional[int]
    confidence: float
    file_path: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class FindingFilter(BaseModel):
    severity: Optional[list[str]] = None
    category: Optional[list[str]] = None
    file_path: Optional[str] = None
    page: int = Field(default=1, ge=1)
    size: int = Field(default=50, ge=1, le=200)


class FindingStats(BaseModel):
    total: int
    by_severity: dict[str, int]
    by_category: dict[str, int]
    critical: int
    high: int
    medium: int
    low: int


class FindingListResponse(BaseModel):
    items: list[FindingResponse]
    total: int
    page: int
    size: int
    stats: Optional[FindingStats] = None
