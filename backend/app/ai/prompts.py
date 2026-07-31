from __future__ import annotations

"""
Prompt templates for each supported language.
Each template instructs the LLM to return a structured JSON analysis.
"""

SYSTEM_PROMPT = """You are an expert Senior Software Engineer and Code Reviewer with 15+ years of experience.
Your job is to thoroughly analyze the provided source code and return a detailed JSON review.

IMPORTANT RULES:
1. Return ONLY valid JSON — no markdown, no prose, no code fences.
2. Be specific. Include line numbers when possible.
3. Rate confidence 0.0–1.0 based on certainty of the finding.
4. Every finding must have a practical, actionable suggestion.
5. Evaluate ALL aspects: bugs, security, performance, architecture, readability, tests, docs.
"""

FILE_REVIEW_PROMPT = """Analyze the following {language} code file.

File: {file_path}
Language: {language}
Lines: {line_count}

=== CODE ===
{code}
=== END CODE ===

Return a JSON object with EXACTLY this structure:
{{
  "overall_score": <int 0-100>,
  "summary": "<2-3 sentence summary of the code quality>",
  "scores": {{
    "security": <int 0-100>,
    "performance": <int 0-100>,
    "architecture": <int 0-100>,
    "maintainability": <int 0-100>,
    "complexity": <int 0-100>,
    "documentation": <int 0-100>
  }},
  "findings": [
    {{
      "severity": "<critical|high|medium|low|info>",
      "category": "<bug|performance|security|architecture|readability|testing|documentation|refactoring|code_smell|duplicate|naming|solid|complexity|best_practice>",
      "title": "<short title>",
      "description": "<detailed description of the issue>",
      "why_problem": "<explain why this is a problem>",
      "suggestion": "<concrete fix suggestion>",
      "code_example": "<optional corrected code snippet>",
      "line_start": <line number or null>,
      "line_end": <line number or null>,
      "confidence": <float 0.0-1.0>
    }}
  ]
}}

Focus on:
- Actual bugs and logic errors
- Security vulnerabilities (injection, unsafe operations, hardcoded secrets)
- Performance bottlenecks (N+1, unnecessary loops, memory leaks)
- SOLID principle violations
- Clean code / naming conventions
- Missing error handling
- Missing tests
- Documentation quality
- Code duplication
- Complexity (cognitive and cyclomatic)
"""

CHUNK_REVIEW_PROMPT = """Analyze this CHUNK (lines {start_line}-{end_line}) of a {language} file.

File: {file_path}
Chunk {chunk_index} of {total_chunks}

=== CODE CHUNK ===
{code}
=== END CHUNK ===

Return a JSON object with EXACTLY this structure:
{{
  "findings": [
    {{
      "severity": "<critical|high|medium|low|info>",
      "category": "<bug|performance|security|architecture|readability|testing|documentation|refactoring|code_smell|duplicate|naming|solid|complexity|best_practice>",
      "title": "<short title>",
      "description": "<detailed description>",
      "why_problem": "<why this is a problem>",
      "suggestion": "<concrete fix>",
      "code_example": "<optional corrected snippet>",
      "line_start": <absolute line number or null>,
      "line_end": <absolute line number or null>,
      "confidence": <float 0.0-1.0>
    }}
  ]
}}
"""

REPOSITORY_SUMMARY_PROMPT = """You have reviewed {total_files} files in a {primary_language} repository.

Summary of findings:
- Critical: {critical_count}
- High: {high_count}
- Medium: {medium_count}
- Low: {low_count}

Top issues found:
{top_issues}

Scores:
- Security: {security_score}/100
- Performance: {performance_score}/100
- Architecture: {architecture_score}/100
- Maintainability: {maintainability_score}/100

Return a JSON object:
{{
  "overall_summary": "<comprehensive 3-5 sentence summary>",
  "key_strengths": ["<strength 1>", "<strength 2>"],
  "critical_areas": ["<area 1>", "<area 2>"],
  "recommended_actions": [
    {{
      "priority": "<high|medium|low>",
      "action": "<what to do>",
      "impact": "<expected benefit>"
    }}
  ]
}}
"""

# Language-specific hints added to the base prompt
LANGUAGE_HINTS: dict[str, str] = {
    "python": "Pay special attention to: type hints, exception handling breadth, mutable defaults, resource management (context managers), async/await correctness.",
    "javascript": "Focus on: async/await vs callbacks, prototype pollution, XSS vectors, null/undefined checks, memory leaks in event listeners.",
    "typescript": "Focus on: proper typing (avoid 'any'), strict null checks, generic usage, interface vs type, type assertions.",
    "java": "Focus on: null pointer dereferences, checked exception handling, resource leaks, synchronized blocks, design patterns.",
    "go": "Focus on: goroutine leaks, channel usage, error handling patterns, defer usage, context propagation.",
    "csharp": "Focus on: IDisposable patterns, async/await correctness, LINQ query efficiency, null reference, thread safety.",
    "cpp": "Focus on: memory leaks, buffer overflows, undefined behavior, RAII patterns, const correctness.",
    "php": "Focus on: SQL injection, XSS, CSRF, type juggling, insecure file operations.",
    "rust": "Focus on: unsafe blocks, lifetime correctness, error propagation, panic usage.",
    "kotlin": "Focus on: null safety, coroutine scope, sealed classes, extension functions.",
}


def build_file_prompt(
    code: str,
    file_path: str,
    language: str,
    line_count: int,
) -> str:
    hint = LANGUAGE_HINTS.get(language.lower(), "")
    prompt = FILE_REVIEW_PROMPT.format(
        language=language,
        file_path=file_path,
        line_count=line_count,
        code=code,
    )
    if hint:
        prompt += f"\n\nLanguage-specific focus for {language}:\n{hint}"
    return prompt


def build_chunk_prompt(
    code: str,
    file_path: str,
    language: str,
    start_line: int,
    end_line: int,
    chunk_index: int,
    total_chunks: int,
) -> str:
    return CHUNK_REVIEW_PROMPT.format(
        language=language,
        file_path=file_path,
        code=code,
        start_line=start_line,
        end_line=end_line,
        chunk_index=chunk_index,
        total_chunks=total_chunks,
    )


def build_summary_prompt(
    total_files: int,
    primary_language: str,
    critical_count: int,
    high_count: int,
    medium_count: int,
    low_count: int,
    top_issues: str,
    security_score: float,
    performance_score: float,
    architecture_score: float,
    maintainability_score: float,
) -> str:
    return REPOSITORY_SUMMARY_PROMPT.format(
        total_files=total_files,
        primary_language=primary_language,
        critical_count=critical_count,
        high_count=high_count,
        medium_count=medium_count,
        low_count=low_count,
        top_issues=top_issues,
        security_score=int(security_score),
        performance_score=int(performance_score),
        architecture_score=int(architecture_score),
        maintainability_score=int(maintainability_score),
    )
