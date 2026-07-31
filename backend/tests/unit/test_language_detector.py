"""Unit tests for language detection."""

import pytest
from app.utils.language_detector import detect_language, is_analyzable, get_language_stats


@pytest.mark.parametrize("path,expected", [
    ("main.py", "python"),
    ("app.js", "javascript"),
    ("index.ts", "typescript"),
    ("App.tsx", "typescript"),
    ("Main.java", "java"),
    ("server.go", "go"),
    ("Program.cs", "csharp"),
    ("main.cpp", "cpp"),
    ("index.php", "php"),
    ("lib.rs", "rust"),
    ("MainActivity.kt", "kotlin"),
    ("Dockerfile", "dockerfile"),
    ("Makefile", "makefile"),
    ("config.yml", "yaml"),
    ("data.json", "json"),
])
def test_detect_language(path: str, expected: str):
    assert detect_language(path) == expected


def test_detect_unknown():
    assert detect_language("file.xyz123") is None


def test_is_analyzable_python():
    assert is_analyzable("script.py") is True


def test_is_analyzable_image():
    assert is_analyzable("photo.jpg") is False


def test_is_analyzable_binary():
    assert is_analyzable("program.exe") is False


def test_language_stats():
    paths = ["a.py", "b.py", "c.js", "d.ts", "e.go"]
    stats = get_language_stats(paths)
    assert stats["python"] == 2
    assert stats["javascript"] == 1
    assert stats["typescript"] == 1
    assert stats["go"] == 1
