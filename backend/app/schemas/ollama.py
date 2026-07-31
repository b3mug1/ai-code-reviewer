from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class OllamaModel(BaseModel):
    name: str
    size: Optional[int] = None
    modified_at: Optional[str] = None
    digest: Optional[str] = None


class OllamaStatusResponse(BaseModel):
    available: bool
    base_url: str
    models: list[OllamaModel] = []
    error: Optional[str] = None


class OllamaChatRequest(BaseModel):
    model: str
    prompt: str
    stream: bool = False


class OllamaGenerateResponse(BaseModel):
    model: str
    response: str
    done: bool
    prompt_eval_count: Optional[int] = None
    eval_count: Optional[int] = None


class SettingsResponse(BaseModel):
    theme: str
    ollama_url: str
    default_model: Optional[str]
    language: str

    model_config = {"from_attributes": True}


class SettingsUpdate(BaseModel):
    theme: Optional[str] = Field(default=None, pattern="^(light|dark|system)$")
    ollama_url: Optional[str] = Field(default=None, max_length=512)
    default_model: Optional[str] = Field(default=None, max_length=255)
    language: Optional[str] = Field(default=None, max_length=10)


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=255)
    scope: Optional[list[str]] = None  # ["repositories", "findings", "files"]
    severity: Optional[list[str]] = None
    category: Optional[list[str]] = None
    language: Optional[list[str]] = None
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class SearchResult(BaseModel):
    type: str  # "repository" | "finding" | "file"
    id: str
    title: str
    description: Optional[str]
    meta: Optional[dict] = None


class SearchResponse(BaseModel):
    query: str
    results: list[SearchResult]
    total: int
