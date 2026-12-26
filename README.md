<div align="center">
  <img src="docs/assets/hero-banner.svg?v=2" alt="RegulaMind AI" width="100%" />
</div>

<br />

<p align="center">
  <a href="https://github.com/thehardik26/RegulaMindAi-Production/actions/workflows/ci.yml">
    <img src="https://github.com/thehardik26/RegulaMindAi-Production/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <img src="https://img.shields.io/badge/Python-3.11-161b22?style=flat&logo=python&logoColor=e6edf3" alt="Python 3.11" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-161b22?style=flat&logo=fastapi&logoColor=e6edf3" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-161b22?style=flat&logo=react&logoColor=e6edf3" alt="React 19" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-161b22?style=flat&logo=postgresql&logoColor=e6edf3" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Qdrant-Vector%20DB-161b22?style=flat" alt="Qdrant" />
  <img src="https://img.shields.io/badge/Gemini-3.5%20Flash--Lite-161b22?style=flat&logo=google&logoColor=e6edf3" alt="Gemini 3.5 Flash-Lite" />
</p>

<p align="center">
  <a href="#pipeline">Pipeline</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#api-reference">API Reference</a> ·
  <a href="#security">Security</a> ·
  <a href="#testing--ci">Testing &amp; CI</a>
</p>

---

## Overview

**RegulaMind AI** is a regulatory intelligence and compliance workspace for financial teams. It ingests regulatory circulars and internal policies (`PDF` / `DOCX`), stores chunk embeddings in **Qdrant** alongside relational records in **PostgreSQL**, and supports **cited RAG chat**, **version-to-version diffs**, **compliance gap analysis**, and **remediation tracking**.

Every AI workflow treats uploaded documents as untrusted data, cites retrieved source passages (`[Source 1]`), refuses to answer when evidence falls below threshold, and frames gap findings for **human compliance review**.

---

## Pipeline

<div align="center">
  <img src="docs/assets/workflow-pipeline.svg?v=2" alt="RegulaMind AI Ingestion and RAG Pipeline" width="100%" />
</div>

---

## Features

| Module | Description |
| :--- | :--- |
| **Document Library** | Upload and index `PDF` / `DOCX` files with SHA-256 deduplication, magic-byte validation, 20 MB cap, regulator tags (`RBI`, `FATF`, `Internal`, `Other`), and indexing status tracking. |
| **AI Compliance Chat** | Semantic retrieval via Qdrant (`all-MiniLM-L6-v2`, 384-dim cosine similarity) with regulator filtering, score gating (`0.25`), inline `[Source N]` citations, and explicit insufficient-evidence handling. |
| **Regulatory Comparison** | Line-level diff engine (`difflib.SequenceMatcher`) between two document versions paired with **Gemini 3.5 Flash-Lite** summaries separating literal text changes from business impact. |
| **Compliance Gap Analysis** | Compares external regulations against internal policies/SOPs and records potential gaps with analyst review states (`potential`, `confirmed`, `amended`, `rejected`). |
| **Action Tracker & Audit Logs** | Tracks remediation tasks (`open`, `in_progress`, `resolved`) with due dates and logs mutations in `audit_logs` (RBAC-protected for `admin` / `analyst`). |
| **Executive Dashboard** | Live Recharts metrics covering document counts, indexed versions, regulatory changes, and gap status breakdowns. |
| **Workspace UI** | React 19 + MUI 9 with custom shield logo, dynamic per-page titles/descriptions, persistent Light/Dark mode, protected routes, Redux Toolkit auth state, and initials avatar header. |

---

## Architecture

```mermaid
flowchart LR
    U["Compliance Analyst\n(React 19 + MUI 9)"] -->|Bearer JWT| API["FastAPI Backend\n(/api/v1)"]
    API --> AUTH["Auth & RBAC\n(PyJWT + bcrypt)"]
    API --> ING["Ingestion Engine\n(PyMuPDF / python-docx)"]
    ING --> EMB["SentenceTransformers\n(all-MiniLM-L6-v2)"]
    EMB --> Q["Qdrant Vector DB\n(:6333)"]
    API --> PG["PostgreSQL 16\n(SQLAlchemy + Alembic)"]
    API --> GEM["Google Gemini\n(gemini-3.5-flash-lite)"]
    Q -.->|Top-K Passages| GEM
    GEM -.->|Cited Answers & Gaps| API
```

---

## Quick Start

### Prerequisites
* Python 3.11
* Node.js 20+ (22 recommended)
* Docker Desktop (PostgreSQL 16 and Qdrant)
* Google Gemini API key

### 1. Start infrastructure

```bash
git clone https://github.com/thehardik26/RegulaMindAi-Production.git
cd RegulaMindAi-Production/docker
docker compose up -d
docker compose ps
```

| Service | Host Port | Notes |
| :--- | :--- | :--- |
| PostgreSQL 16 | `localhost:5433` | Mapped `5433:5432` to avoid conflicts with local Postgres |
| Qdrant | `http://localhost:6333` | gRPC on `6334` |

### 2. Configure & run the backend

```bash
cd ../backend
cp .env.example .env
# Set SECRET_KEY, GEMINI_API_KEY (and optional GEMINI_MODEL)

python -m venv venv
# Git Bash:   source venv/Scripts/activate
# PowerShell: .\venv\Scripts\Activate.ps1
# macOS/Linux: source venv/bin/activate

python -m pip install --upgrade pip
pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload
```

* API: `http://127.0.0.1:8000`
* Swagger docs: `http://127.0.0.1:8000/docs`

To initialize via Alembic instead of startup `create_all`, run `alembic revision --autogenerate -m "initial_schema"` and `alembic upgrade head` against an empty database.

### 3. Run the frontend

```bash
cd ../frontend
npm install
npm run dev
```

* App: `http://localhost:5173`

Self-registration assigns the `viewer` role by default. To access `GET /api/v1/audit-logs/`, promote a user to `analyst` or `admin` in PostgreSQL (`user_roles`).

---

## API Reference

All endpoints except `/health`, `/auth/register`, and `/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service health check |
| `POST` | `/api/v1/auth/register` | Public | Register user (assigned `viewer`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and issue JWT |
| `GET` | `/api/v1/auth/me` | JWT | Current user profile and roles |
| `POST` | `/api/v1/documents/upload` | JWT | Upload, validate, chunk, embed & index PDF/DOCX |
| `GET` | `/api/v1/documents/` | JWT | List documents and versions |
| `POST` | `/api/v1/chat/ask` | JWT | Source-cited RAG Q&A |
| `POST` | `/api/v1/comparisons/compare` | JWT | Diff two versions + AI change summary |
| `POST` | `/api/v1/gap-analysis/assess` | JWT | Run gap analysis (regulation vs policy) |
| `PATCH` | `/api/v1/gap-analysis/gaps/{gap_id}/status` | JWT | Update analyst review status |
| `GET` | `/api/v1/dashboard/summary` | JWT | Dashboard metrics and aggregates |
| `GET` | `/api/v1/actions/` | JWT | List remediation actions |
| `POST` | `/api/v1/actions/` | JWT | Create action (writes audit log) |
| `PATCH` | `/api/v1/actions/{action_id}/status` | JWT | Update action status (writes audit log) |
| `GET` | `/api/v1/audit-logs/` | `admin` / `analyst` | Read audit trail |

---

## Security

* **Authentication:** `PyJWT` (`HS256` explicitly enforced) and `bcrypt` (8–72 UTF-8 bytes) instead of legacy `python-jose` / `passlib`.
* **Authorization:** `Depends(get_current_user)` on all protected routes, least-privilege `viewer` role on self-registration, and `require_roles("admin", "analyst")` on audit logs.
* **Upload validation:** Cross-platform filename sanitization, resolved path containment check, 20 MB cap, PDF (`%PDF-`) / DOCX (`PK\x03\x04`) magic-byte checks, SHA-256 deduplication, and rollback + file cleanup on failures.
* **HTTP & prompt guardrails:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict prompt instructions treating document text as untrusted data.
* **Secrets hygiene:** Root `.gitignore` excludes `.env`, `backend/venv/`, `backend/uploads/`, and `node_modules/`. Template variables live in `backend/.env.example`.

---

## Testing & CI

Every push and pull request to `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

| Layer | Local Command | CI Check |
| :--- | :--- | :--- |
| **Backend tests** | `cd backend && pytest -v` | In-memory SQLite + FastAPI `TestClient` |
| **Backend lint** | `cd backend && ruff check app tests` | Ruff (`E`, `F`, `B`, `I`) |
| **Backend security** | `cd backend && bandit -r app -ll` | Static security analysis |
| **Python audit** | `cd backend && pip-audit -r requirements.txt` | Advisory dependency vulnerability scan |
| **Frontend lint** | `cd frontend && npm run lint` | ESLint 10 + React Hooks rules |
| **Frontend tests** | `cd frontend && npm test` | Vitest unit tests |
| **Frontend build** | `cd frontend && npm run build` | Vite 8 production bundle |
| **Node audit** | `cd frontend && npm audit --audit-level=high` | Dependency vulnerability scan |

---

<details>
<summary><strong>Project Structure</strong></summary>

```text
RegulaMindAi-Production/
├── .github/workflows/ci.yml
├── .gitignore
├── README.md
├── docs/assets/
│   ├── hero-banner.svg
│   └── workflow-pipeline.svg
├── docker/
│   └── docker-compose.yml
├── backend/
│   ├── alembic/
│   ├── app/
│   │   ├── api/v1/endpoints/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   └── services/
│   ├── tests/
│   ├── pyproject.toml
│   ├── pytest.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
└── frontend/
    ├── public/favicon.svg
    ├── src/
    │   ├── api/
    │   ├── layouts/
    │   ├── pages/
    │   ├── routes/
    │   ├── store/
    │   ├── theme/
    │   └── __tests__/
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    └── vite.config.js
```

</details>

---

<p align="center">
  <sub>RegulaMind AI · Built for traceable compliance review and engineering clarity.</sub>
</p>
