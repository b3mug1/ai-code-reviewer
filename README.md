# 🤖 AI Code Reviewer

An enterprise-grade, privacy-first web application that performs automated, deep source code reviews using locally running LLMs via **Ollama**.

> **No paid cloud AI providers required.** 100% offline, local execution.

---

## ✨ Features

- **ZIP & GitHub Repositories**: Upload `.zip` archives or connect public/private GitHub repositories directly.
- **Local Ollama AI**: Automatic detection of locally installed models (`qwen2.5:7b`, `deepseek-r1`, `llama3`, `gemma`, etc.).
- **Multi-Language Support**: Full analysis support for Python, Java, JavaScript, TypeScript, Go, C#, C++, PHP, Rust, and Kotlin.
- **Deep Code Analysis**:
  - Code Quality & Clean Architecture
  - Security Vulnerabilities (OWASP, Injection, Secrets)
  - Performance Bottlenecks & N+1 Queries
  - SOLID Principles & Refactoring Opportunities
  - Complexity & Documentation Coverage
- **Interactive VSCode-like Code Viewer**: Syntax-highlighted code viewer with inline AI issue markers and suggestions.
- **Async Task Queue**: Celery + RabbitMQ + Redis stack powering asynchronous, non-blocking repository processing with live progress updates (0%–100%).
- **Exportable Reports**: Generate detailed reports in **PDF**, **Markdown**, or **JSON** formats.
- **Global Search & Filtering**: Fast multi-scope search across repositories, files, and findings.

---

## 🛠 Tech Stack

### Backend
- **Framework**: Python 3.12, FastAPI
- **Database**: PostgreSQL, SQLAlchemy 2.0 (Async), Alembic
- **Task Queue**: Celery, RabbitMQ, Redis
- **Security**: JWT Authentication, Passlib (bcrypt), Zip-Slip & Path Traversal Guards
- **AI Backend**: Ollama HTTP REST API (`http://localhost:11434`)

### Frontend
- **Framework**: Next.js 14 (App Router, TypeScript)
- **Styling**: TailwindCSS, Framer Motion
- **Editor**: CodeMirror 6 with multi-language support
- **Charts**: Recharts (Radar, Pie, Bar)
- **State**: Zustand

---

## 🚀 Quick Start (Docker Compose)

### 1. Prerequisites
- [Docker Engine](https://docs.docker.com/engine/install/) & Docker Compose
- [Ollama](https://ollama.ai/) running locally (`ollama serve`)
- At least one model installed (e.g. `ollama pull qwen2.5:7b`)

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Launch Application
```bash
docker compose up --build -d
```

Access the application components:
- **Frontend Dashboard**: `http://localhost:5000`
- **Backend API & Swagger Docs**: `http://localhost:8000/api/docs`
- **Flower Worker Monitor**: `http://localhost:5555`

---

## 💻 Local Development Setup

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Run FastAPI dev server
uvicorn app.main:app --reload --port 8000
```

### Celery Worker
```bash
cd backend
celery -A app.workers.celery_app worker --loglevel=info -Q analysis,reports
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 🧪 Testing

```bash
# Run pytest unit and integration tests
cd backend
pytest tests/ -v
```

---

## 🛡 Security Features

1. **Strict Zip Validation**: Protects against Zip Slip path traversal and Zip Bomb decompression attacks.
2. **Path Traversal Guards**: Restricts file reading strictly to repository roots.
3. **Local AI Isolation**: Code never leaves your local network; no external LLM API calls are made.
4. **JWT Security**: Secure access tokens with refresh token rotation.

---

## 📄 License
MIT License. Free for personal and enterprise local deployment.
