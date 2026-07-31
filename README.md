
# AI Code Reviewer — Local LLM-Powered Code Analysis

Lightweight, privacy-focused code review platform that runs entirely on your infrastructure using locally hosted Ollama models. Built for teams who want deep automated code analysis without sending code to external cloud LLMs.

Highlights:

- Fast automated code reviews for repositories and ZIP uploads
- Local-first AI via Ollama (no cloud LLM required)
- Multi-language analysis, security and quality checks, and exportable reports

---

Table of Contents
- [Quicklinks](#quicklinks)
- [Features](#features)
- [Architecture](#architecture)
- [Quick Start (Docker Compose)](#quick-start-docker-compose)
- [Local Development](#local-development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License & Credits](#license--credits)

---

## Quicklinks

- Frontend: `http://localhost:5000`
- Backend API docs: `http://localhost:8000/api/docs`
- Worker monitor (Flower): `http://localhost:5555`

---

## Features

- Upload `.zip` archives or connect GitHub repositories for analysis
- Local Ollama integration (runs against models you host)
- Multi-language static analysis and AI-driven heuristics
- Security scanning (secrets, injections, OWASP patterns)
- Performance & complexity insights (N+1, hotspots)
- Interactive code viewer with inline AI findings
- Asynchronous processing with Celery, RabbitMQ, and Redis
- Export reports to PDF, Markdown, or JSON

---

## Architecture

- Backend: FastAPI (Python 3.12), SQLAlchemy (async), Alembic migrations
- Queue: Celery tasks executed by workers, coordinated via Redis/RabbitMQ
- Frontend: Next.js 14 (TypeScript) + TailwindCSS
- Local LLM: Ollama HTTP API (recommended default `http://localhost:11434`)

Key folders:

- Backend sources: [backend](backend/)
- Frontend app: [frontend](frontend/)
- Worker tasks: [backend/app/workers/tasks](backend/app/workers/tasks)

---

## Quick Start (Docker Compose)

Recommended: Docker + Ollama running locally.

1. Install prerequisites

```bash
# Docker & Docker Compose
# Ollama: https://ollama.ai/  (start with `ollama serve`)
# Pull at least one model, e.g.:
ollama pull qwen2.5:7b
```

2. Copy environment example

```bash
cp .env.example .env
```

3. Build and run everything

```bash
docker compose up --build -d
```

4. Open the UI

- Frontend: `http://localhost:5000`
- API docs: `http://localhost:8000/api/docs`

Notes:
- If you are on Windows Powershell, use `copy .env.example .env` instead of `cp`.

---

## Local Development

These steps help when iterating on backend or frontend code.

### Backend (venv)

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate
pip install -r requirements.txt

# Configure environment variables (see .env.example)
# Run DB migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000
```

API docs and interactive testing: `http://localhost:8000/api/docs`

### Celery workers

```bash
cd backend
celery -A app.workers.celery_app worker --loglevel=info -Q analysis,reports
```

Use Flower to inspect tasks: `http://localhost:5555`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Default frontend port: `http://localhost:5000`

---

## Environment & Configuration

- Copy `.env.example` → `.env` and set Postgres, Redis, and Ollama endpoints.
- Key settings live in `backend/app/core/config.py`.

Recommended values:

- `OLLAMA_URL`: `http://host.docker.internal:11434` (Docker) or `http://localhost:11434` (local)
- `DATABASE_URL`: `postgresql+asyncpg://user:pass@postgres:5432/dbname`

---

## Testing

Run backend tests with pytest:

```bash
cd backend
pytest -q
```

Unit tests are under `backend/tests/unit` and integration tests under `backend/tests/integration`.

---

## Deployment

- Docker Compose is the simplest production-like deployment for demo and internal use.
- For production, deploy backend services behind an HTTPS reverse proxy (e.g. Nginx), secure Redis/Postgres, and run Ollama on a dedicated host with sufficient memory.

---

## Troubleshooting

- Ollama not reachable: ensure `ollama serve` is running and `OLLAMA_URL` points to the correct host/port.
- Worker tasks stuck: open Flower (`http://localhost:5555`) and inspect queues; restart Celery workers.
- Database migration errors: confirm `DATABASE_URL` and run `alembic upgrade head`.

If you need targeted help, open an issue with logs and reproduction steps.

---

## Contributing

Contributions are welcome. Suggested workflow:

1. Fork the repo and create a feature branch
2. Run tests and linters before submitting a PR
3. Keep changes focused and include a short description

See code structure in [backend](backend/) and [frontend](frontend/).

---

## License & Credits

This project is available under the MIT License.

---

If you'd like, I can also:

- Add a short `CONTRIBUTING.md` with PR checklist
- Create a minimal `docker-compose.override.yml` for local dev
- Add CI steps (GitHub Actions) for tests and linting

---

Happy hacking — and let me know if you want a tailored README variant for onboarding new contributors!

