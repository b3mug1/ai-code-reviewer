from __future__ import annotations

"""
Parse raw AI JSON responses into structured Finding objects.
Uses multiple strategies to handle imperfect LLM output.
"""

import json
import re
from typing import Any

import structlog

logger = structlog.get_logger(__name__)

# Valid enums
VALID_SEVERITIES = {"critical", "high", "medium", "low", "info"}
VALID_CATEGORIES = {
    "bug", "performance", "security", "architecture", "readability",
    "testing", "documentation", "refactoring", "code_smell", "duplicate",
    "naming", "solid", "complexity", "best_practice",
}


def extract_json_from_text(text: str) -> str | None:
    """Try to extract a JSON object from raw LLM text."""
    text = text.strip()

    # Already valid JSON?
    if text.startswith("{") or text.startswith("["):
        return text

    # Strip markdown code fences
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        return fenced.group(1)

    # Find first { ... } block
    brace_match = re.search(r"\{.*\}", text, re.DOTALL)
    if brace_match:
        return brace_match.group(0)

    return None


def parse_file_review(raw_response: str, file_path: str) -> dict[str, Any]:
    """
    Parse a full-file review response.
    Returns a normalized dict with 'findings', 'scores', 'summary', 'overall_score'.
    """
    json_str = extract_json_from_text(raw_response)
    if not json_str:
        logger.warning("No JSON found in AI response", file=file_path)
        return _empty_review()

    try:
        data = json.loads(json_str)
    except json.JSONDecodeError as exc:
        logger.warning("JSON decode error", file=file_path, error=str(exc))
        # Try to salvage partial JSON
        data = _try_partial_json(json_str)

    if isinstance(data, list):
        data = {"findings": data}
    elif not isinstance(data, dict):
        return _empty_review()

    return _normalize_review(data)


def parse_chunk_review(raw_response: str, start_line: int) -> list[dict[str, Any]]:
    """Parse a chunk review response and return list of normalized findings."""
    json_str = extract_json_from_text(raw_response)
    if not json_str:
        return []

    try:
        data = json.loads(json_str)
    except json.JSONDecodeError:
        data = _try_partial_json(json_str)

    if isinstance(data, list):
        findings = data
    elif isinstance(data, dict):
        findings = data.get("findings", [])
    else:
        findings = []

    if not isinstance(findings, list):
        findings = []

    return [_normalize_finding(f) for f in findings if isinstance(f, dict)]


def _normalize_review(data: dict[str, Any]) -> dict[str, Any]:
    findings_raw = data.get("findings", [])
    if not isinstance(findings_raw, list):
        findings_raw = []

    findings = [_normalize_finding(f) for f in findings_raw if isinstance(f, dict)]
    scores = data.get("scores", {})
    if not isinstance(scores, dict):
        scores = {}

    return {
        "overall_score": _clamp_score(data.get("overall_score", 70)),
        "summary": str(data.get("summary", ""))[:2000],
        "scores": {
            "security": _clamp_score(scores.get("security", 70)),
            "performance": _clamp_score(scores.get("performance", 70)),
            "architecture": _clamp_score(scores.get("architecture", 70)),
            "maintainability": _clamp_score(scores.get("maintainability", 70)),
            "complexity": _clamp_score(scores.get("complexity", 70)),
            "documentation": _clamp_score(scores.get("documentation", 50)),
        },
        "findings": findings,
    }


def _normalize_finding(f: dict[str, Any]) -> dict[str, Any]:
    severity = str(f.get("severity", "medium")).lower()
    if severity not in VALID_SEVERITIES:
        severity = "medium"

    category = str(f.get("category", "best_practice")).lower()
    if category not in VALID_CATEGORIES:
        # Try to map common variants
        cat_map = {
            "code smell": "code_smell",
            "codesmell": "code_smell",
            "best practices": "best_practice",
            "test": "testing",
            "doc": "documentation",
        }
        category = cat_map.get(category, "best_practice")

    line_start = f.get("line_start")
    line_end = f.get("line_end")

    return {
        "severity": severity,
        "category": category,
        "title": str(f.get("title") or "Code issue")[:512],
        "description": str(f.get("description") or "")[:4000],
        "why_problem": str(f.get("why_problem") or "")[:2000] or None,
        "suggestion": str(f.get("suggestion") or "")[:2000] or None,
        "code_example": str(f.get("code_example") or "")[:4000] or None,
        "line_start": _safe_int(line_start),
        "line_end": _safe_int(line_end),
        "confidence": _safe_confidence(f.get("confidence", 0.8)),
    }


def _safe_int(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _safe_confidence(value: Any) -> float:
    if value is None or isinstance(value, bool):
        return 0.8
    try:
        return min(1.0, max(0.0, float(value)))
    except (TypeError, ValueError):
        return 0.8


def _clamp_score(value: Any) -> float:
    try:
        return min(100.0, max(0.0, float(value)))
    except (TypeError, ValueError):
        return 70.0


def _empty_review() -> dict[str, Any]:
    return {
        "overall_score": 70.0,
        "summary": "Unable to parse review response.",
        "scores": {
            "security": 70.0,
            "performance": 70.0,
            "architecture": 70.0,
            "maintainability": 70.0,
            "complexity": 70.0,
            "documentation": 50.0,
        },
        "findings": [],
    }


def _try_partial_json(text: str) -> dict[str, Any]:
    """Last-resort: try to close truncated JSON."""
    try:
        # Count braces and try to close
        open_braces = text.count("{") - text.count("}")
        text_fixed = text + "}" * open_braces
        return json.loads(text_fixed)
    except Exception:
        return {}
