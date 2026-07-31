from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl


class RepositoryCreateZip(BaseModel):
    project_id: UUID
    name: str = Field(min_length=1, max_length=255)


class RepositoryCreateGitHub(BaseModel):
    project_id: UUID
    name: str = Field(min_length=1, max_length=255)
    github_url: str = Field(min_length=10, max_length=512)
    github_branch: str = Field(default="main", max_length=255)


class RepositoryResponse(BaseModel):
    id: UUID
    project_id: UUID
    name: str
    source_type: str
    github_url: Optional[str]
    github_branch: Optional[str]
    language_stats: Optional[dict]
    total_files: int
    total_size_bytes: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class FileTreeNode(BaseModel):
    id: str
    name: str
    path: str
    type: str  # "file" | "folder"
    language: Optional[str] = None
    size_bytes: Optional[int] = None
    line_count: Optional[int] = None
    children: Optional[list["FileTreeNode"]] = None


class FileContentResponse(BaseModel):
    id: UUID
    path: str
    name: str
    language: Optional[str]
    content: str
    line_count: int
    size_bytes: int
