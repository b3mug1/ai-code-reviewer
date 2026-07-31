from __future__ import annotations

"""
File content chunker — splits large files into overlapping segments
so they fit within LLM context windows.
"""

from dataclasses import dataclass
from typing import Iterator

from app.core.config import settings


@dataclass
class Chunk:
    content: str
    start_line: int  # 1-based
    end_line: int
    chunk_index: int
    total_chunks: int


def chunk_code(
    content: str,
    chunk_size: int | None = None,
    overlap: int | None = None,
) -> list[Chunk]:
    """
    Split source code into overlapping line-based chunks.

    Args:
        content: Raw file content.
        chunk_size: Lines per chunk (default from settings).
        overlap: Overlap lines between chunks (default from settings).

    Returns:
        List of Chunk objects. If content fits in one chunk, returns [Chunk(...)].
    """
    chunk_size = chunk_size or settings.CHUNK_SIZE_LINES
    overlap = overlap or settings.CHUNK_OVERLAP_LINES

    lines = content.splitlines()
    total_lines = len(lines)

    if total_lines <= chunk_size:
        return [
            Chunk(
                content=content,
                start_line=1,
                end_line=total_lines,
                chunk_index=1,
                total_chunks=1,
            )
        ]

    chunks: list[Chunk] = []
    step = max(1, chunk_size - overlap)
    starts = list(range(0, total_lines, step))
    total_chunks = len(starts)

    for idx, start_idx in enumerate(starts):
        end_idx = min(start_idx + chunk_size, total_lines)
        chunk_lines = lines[start_idx:end_idx]
        chunks.append(
            Chunk(
                content="\n".join(chunk_lines),
                start_line=start_idx + 1,
                end_line=end_idx,
                chunk_index=idx + 1,
                total_chunks=total_chunks,
            )
        )

    return chunks


def should_chunk(content: str, max_lines: int | None = None) -> bool:
    """Return True if the file needs chunking."""
    limit = max_lines or settings.CHUNK_SIZE_LINES
    return len(content.splitlines()) > limit


def estimate_tokens(text: str) -> int:
    """Rough token estimate: ~4 characters per token."""
    return len(text) // 4
