
# AI Code Reviewer — Token Harbor-Powered Code Analysis

Lightweight code review platform that analyzes repositories using models available through the Token Harbor API. The backend sends code snippets to Token Harbor for analysis.

Highlights:

- Fast automated code reviews for repositories and ZIP uploads
- Token Harbor AI through its OpenAI-compatible API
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
- Token Harbor model catalog and API key authentication
- Short-lived access tokens with HttpOnly refresh cookies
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
- Frontend: Next.js 16 (TypeScript) + Tailwind CSS 4
- AI provider: Token Harbor OpenAI-compatible API (`https://tokenharbor.ai/v1`)

Key folders:

- Backend sources: [backend](backend/)
- Frontend app: [frontend](frontend/)
- Worker tasks: [backend/app/workers/tasks](backend/app/workers/tasks)

---

## Quick Start (Docker Compose)

Recommended: Docker and a Token Harbor API key.

1. Install prerequisites

```bash
# Docker & Docker Compose
# Create an API key at https://tokenharbor.ai/ and add it to .env
```

2. Create a local environment with unique credentials

```bash
python scripts/init_env.py
```

Add your `TOKENHARBOR_API_KEY` to the generated `.env`. The application does not contain a provider key. `TOKENHARBOR_ALLOWED_MODELS` limits which model IDs users may run; set it to the models enabled for your account.

3. Build and run everything

```bash
docker compose up --build -d
```

4. Open the UI

- Frontend: `http://localhost:5000`
- API docs: `http://localhost:18000/api/docs`

Notes:
- Set `TOKENHARBOR_API_KEY` in `.env` before starting the app.
- Compose runs the database migration before starting the API. All published ports bind to `127.0.0.1` for local access. Host ports are configurable in `.env`: PostgreSQL `15432`, Redis `16379`, RabbitMQ `15673`, RabbitMQ Management `15674`, API `18000`, frontend `5000`, and Flower `15555`.
- If you already have Docker volumes, changing database or broker passwords in `.env` also requires updating the credentials in those existing services.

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

# Run python scripts/init_env.py from the repository root first.
# Local database, Redis, and RabbitMQ ports are available on 127.0.0.1
# at 15432, 16379, and 15673 respectively.
# Run DB migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000
```

API docs and interactive testing for the local Uvicorn command: `http://localhost:8000/api/docs`.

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

- Run `python scripts/init_env.py`, then set `TOKENHARBOR_API_KEY` in `.env`.
- Key settings live in `backend/app/core/config.py`.

Recommended values:

- `TOKENHARBOR_BASE_URL`: defaults to `https://tokenharbor.ai/v1`
- `TOKENHARBOR_DEFAULT_MODEL`: model ID used as the default suggestion
- `TOKENHARBOR_ALLOWED_MODELS`: server-side list of model IDs users may run
- `DATABASE_URL`: `postgresql+asyncpg://user:pass@postgres:5432/dbname`

---

## Testing

Run backend unit tests with pytest:

```bash
cd backend
pytest -q tests/unit
```

Integration tests under `backend/tests/integration` require a separate PostgreSQL test database. Frontend checks are `npm run lint`, `npm run type-check`, and `npm run build` from `frontend`.

---

## Deployment

- Docker Compose binds local ports to loopback for demo and internal use.
- For network access, put the frontend and API behind an HTTPS reverse proxy, keep the database and queue private, and store credentials and the Token Harbor API key in a secret manager.
- Set `APP_ENV=production` so refresh cookies require HTTPS. Serve the frontend and API from the same site for `SameSite=Strict` cookies.

---

## Troubleshooting

- Token Harbor unavailable: ensure `TOKENHARBOR_API_KEY` is set and the model is available to that key.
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

