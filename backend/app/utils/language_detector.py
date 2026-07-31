from __future__ import annotations

"""
Utility to detect programming language from file extension and content.
"""

import re
from pathlib import Path

EXTENSION_MAP: dict[str, str] = {
    # Python
    ".py": "python",
    ".pyw": "python",
    ".pyi": "python",
    # JavaScript
    ".js": "javascript",
    ".mjs": "javascript",
    ".cjs": "javascript",
    ".jsx": "javascript",
    # TypeScript
    ".ts": "typescript",
    ".tsx": "typescript",
    ".mts": "typescript",
    # Java
    ".java": "java",
    # Go
    ".go": "go",
    # C#
    ".cs": "csharp",
    # C++
    ".cpp": "cpp",
    ".cxx": "cpp",
    ".cc": "cpp",
    ".c": "c",
    ".h": "c",
    ".hpp": "cpp",
    # PHP
    ".php": "php",
    ".phtml": "php",
    # Rust
    ".rs": "rust",
    # Kotlin
    ".kt": "kotlin",
    ".kts": "kotlin",
    # Ruby
    ".rb": "ruby",
    # Swift
    ".swift": "swift",
    # Scala
    ".scala": "scala",
    # Shell
    ".sh": "bash",
    ".bash": "bash",
    ".zsh": "bash",
    # YAML
    ".yml": "yaml",
    ".yaml": "yaml",
    # JSON
    ".json": "json",
    # SQL
    ".sql": "sql",
    # Markdown
    ".md": "markdown",
    ".mdx": "markdown",
    # HTML
    ".html": "html",
    ".htm": "html",
    # CSS
    ".css": "css",
    ".scss": "scss",
    ".sass": "scss",
    ".less": "less",
    # XML
    ".xml": "xml",
    # Docker
    "Dockerfile": "dockerfile",
    ".dockerfile": "dockerfile",
    # Terraform
    ".tf": "terraform",
    ".hcl": "hcl",
    # Makefile
    "Makefile": "makefile",
    # TOML
    ".toml": "toml",
    # INI / Config
    ".ini": "ini",
    ".cfg": "ini",
    ".conf": "ini",
}

SUPPORTED_LANGUAGES = {
    "python", "javascript", "typescript", "java", "go",
    "csharp", "cpp", "php", "rust", "kotlin",
}

ANALYZABLE_LANGUAGES = SUPPORTED_LANGUAGES | {
    "ruby", "swift", "scala", "bash", "sql", "html", "css", "c",
}


def detect_language(file_path: str) -> str | None:
    """Detect programming language from file path."""
    p = Path(file_path)

    # Check exact filename first (Dockerfile, Makefile, etc.)
    if p.name in EXTENSION_MAP:
        return EXTENSION_MAP[p.name]

    ext = p.suffix.lower()
    return EXTENSION_MAP.get(ext)


def is_analyzable(file_path: str) -> bool:
    """Return True if we should send this file to the LLM."""
    lang = detect_language(file_path)
    if not lang:
        return False
    return lang in ANALYZABLE_LANGUAGES


def get_language_stats(file_paths: list[str]) -> dict[str, int]:
    """Count files per language."""
    stats: dict[str, int] = {}
    for path in file_paths:
        lang = detect_language(path)
        if lang:
            stats[lang] = stats.get(lang, 0) + 1
    return dict(sorted(stats.items(), key=lambda x: x[1], reverse=True))


def get_primary_language(stats: dict[str, int]) -> str:
    """Return the most common language."""
    if not stats:
        return "unknown"
    return max(stats, key=stats.get)  # type: ignore
