"""Unit tests for the code chunker."""

import pytest
from app.ai.chunker import chunk_code, should_chunk, Chunk


def make_content(lines: int) -> str:
    return "\n".join(f"line_{i}" for i in range(1, lines + 1))


def test_small_file_single_chunk():
    content = make_content(50)
    chunks = chunk_code(content, chunk_size=200, overlap=20)
    assert len(chunks) == 1
    assert chunks[0].chunk_index == 1
    assert chunks[0].total_chunks == 1
    assert chunks[0].start_line == 1


def test_large_file_multiple_chunks():
    content = make_content(500)
    chunks = chunk_code(content, chunk_size=200, overlap=20)
    assert len(chunks) > 1
    assert all(isinstance(c, Chunk) for c in chunks)
    # All chunks are numbered correctly
    for i, chunk in enumerate(chunks, 1):
        assert chunk.chunk_index == i
        assert chunk.total_chunks == len(chunks)


def test_overlap_carries_context():
    content = make_content(300)
    chunks = chunk_code(content, chunk_size=200, overlap=20)
    # Second chunk should start before 201
    if len(chunks) > 1:
        assert chunks[1].start_line <= 181  # 200 - 20 overlap + 1


def test_should_chunk_true():
    content = make_content(300)
    assert should_chunk(content, max_lines=200) is True


def test_should_chunk_false():
    content = make_content(100)
    assert should_chunk(content, max_lines=200) is False


def test_exact_boundary():
    content = make_content(200)
    chunks = chunk_code(content, chunk_size=200, overlap=0)
    assert len(chunks) == 1
