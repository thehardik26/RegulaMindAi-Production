<div align="center">

  <img src="docs/assets/hero-banner.svg" alt="RegulaMind AI — Animated Hero Banner" width="100%" />

  <br /><br />

  <a href="https://github.com/thehardik26/RegulaMindAi-Production/actions/workflows/ci.yml">
    <img src="https://github.com/thehardik26/RegulaMindAi-Production/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white" alt="Python 3.11" />
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Qdrant-Vector%20DB-DC244C" alt="Qdrant" />
  <img src="https://img.shields.io/badge/Gemini-3.5%20Flash--Lite-4285F4?logo=google&logoColor=white" alt="Gemini 3.5 Flash-Lite" />
  <img src="https://img.shields.io/badge/Auth-PyJWT%20%2B%20bcrypt-0f172a" alt="PyJWT and bcrypt" />

  <br /><br />

  <p>
    <a href="#-pipeline-in-motion">Pipeline</a> ·
    <a href="#-key-features">Features</a> ·
    <a href="#-architecture">Architecture</a> ·
    <a href="#-quick-start">Quick Start</a> ·
    <a href="#-api-reference">API Reference</a> ·
    <a href="#-security">Security</a> ·
    <a href="#-testing--cicd">Testing &amp; CI</a>
  </p>

</div>

---

## ⚡ Overview

**RegulaMind AI** is a full-stack financial regulatory intelligence and compliance workspace. It ingests regulatory circulars and internal policies (`PDF` / `DOCX`), indexes them semantically into **Qdrant** with relational metadata in **PostgreSQL**, and powers **source-cited RAG chat**, **version-to-version regulatory diffs**, **compliance gap analysis**, and **remediation tracking** with human-in-the-loop review.

> **Design Principle:** Every AI output treats uploaded documents as untrusted data, cites retrieved source passages (`[Source 1]`), refuses to answer when evidence is insufficient, and frames gap findings for **human compliance review** rather than declaring legal conclusions.

---

## 🔄 Pipeline in Motion

<div align="center">
  <img src="docs/assets/workflow-pipeline.svg" alt="Animated RegulaMind AI Ingestion and RAG Pipeline" width="100%" />
</div>

---

## ✨ Key Features

| Module | What It Does |
| :--- | :--- |
| **Document Library** | Upload and index `PDF` / `DOCX` files with SHA-256 deduplication, magic-byte checks, 20 MB cap, regulator tags (`RBI`, `FATF`, `Internal`, `Other`), and processing status tracking. |
| **AI Compliance Chat (RAG)** | Semantic retrieval from Qdrant (`all-MiniLM-L6-v2`, 384-dim cosine similarity) with regulator filtering, evidence-score gating (`0.25`), inline `[Source N]` citations, and explicit insufficient-evidence refusal. |
| **Regulatory Comparison** | Line-level diff engine (`difflib.SequenceMatcher`) between two document versions paired with Gemini 3.5 Flash-Lite change summaries that separate text edits from potential business impact. |
| **Compliance Gap Analysis** | Compares external regulations against internal policies/SOPs, generating structured potential gaps with analyst review states (`potential`, `confirmed`, `amended`, `rejected`). |
| **Action Tracker & Audit Logs** | Turns confirmed gaps into remediation tasks (`open`, `in_progress`, `resolved`) with due dates and records every mutation in the `audit_logs` table (RBAC-protected for `admin` / `analyst`). |
| **Executive Dashboard** | Live metrics and Recharts visualizations covering document inventory, indexed versions, regulatory changes, and gap status breakdowns. |
| **Modern Workspace UI** | React 19 + MUI 9 interface with custom shield logo, dynamic per-page titles/descriptions, persistent Light/Dark mode, protected routing, Redux Toolkit auth state, initials avatar header, and responsive sidebar navigation. |

---

## 🏗 Architecture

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

## 🚀 Quick Start

### Prerequisites
* **Python 3.11**
* **Node.js 22+** (or 20+)
* **Docker Desktop** (for PostgreSQL 16 & Qdrant)
* A **Google Gemini API key**

### 1. Clone & start infrastructure

```bash
git clone https://github.com/thehardik26/RegulaMindAi-Production.git
cd RegulaMindAi-Production/docker
docker compose up -d
docker compose ps
```

| Service | Host URL / Port | Notes |
| :--- | :--- | :--- |
| PostgreSQL 16 | `localhost:5433` | Mapped `"5433:5432"` to avoid local Postgres conflicts |
| Qdrant | `http://localhost:6333` | gRPC exposed on `6334` |

### 2. Configure & run the backend

```bash
cd ../backend
cp .env.example .env
# Edit .env and set SECRET_KEY, GEMINI_API_KEY (and optional GEMINI_MODEL)

python -m venv venv
# Git Bash (Windows): source venv/Scripts/activate
# PowerShell:         .\venv\Scripts\Activate.ps1
# macOS / Linux:      source venv/bin/activate

python -m pip install --upgrade pip
pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload
```

* API base URL: `http://127.0.0.1:8000`
* OpenAPI docs: `http://127.0.0.1:8000/docs`

> **Tip:** To run Alembic migrations instead of startup `create_all`, run `alembic revision --autogenerate -m "initial_schema"` and `alembic upgrade head` against an empty database.

### 3. Run the frontend

```bash
cd ../frontend
npm install
npm run dev
```

* App URL: `http://localhost:5173`

> **Note on roles:** Self-registration always assigns the least-privileged `viewer` role. To grant `analyst` or `admin` access (required for `GET /api/v1/audit-logs/`), assign the role in PostgreSQL via `user_roles`.

---

## 📡 API Reference

All routes except `/health`, `/auth/register`, and `/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service health check |
| `POST` | `/api/v1/auth/register` | Public | Register user (always assigned `viewer`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/v1/auth/me` | JWT | Current user profile and roles |
| `POST` | `/api/v1/documents/upload` | JWT | Upload, validate, chunk, embed & index PDF/DOCX |
| `GET` | `/api/v1/documents/` | JWT | List documents and versions |
| `POST` | `/api/v1/chat/ask` | JWT | Source-cited RAG compliance Q&A |
| `POST` | `/api/v1/comparisons/compare` | JWT | Diff two versions + AI change summary |
| `POST` | `/api/v1/gap-analysis/assess` | JWT | Run AI gap analysis (regulation vs policy) |
| `PATCH` | `/api/v1/gap-analysis/gaps/{gap_id}/status` | JWT | Update analyst review status |
| `GET` | `/api/v1/dashboard/summary` | JWT | Dashboard metrics and chart aggregates |
| `GET` | `/api/v1/actions/` | JWT | List compliance remediation actions |
| `POST` | `/api/v1/actions/` | JWT | Create action (writes audit log) |
| `PATCH` | `/api/v1/actions/{action_id}/status` | JWT | Update action status (writes audit log) |
| `GET` | `/api/v1/audit-logs/` | `admin` / `analyst` | Read audit trail |

---

## 🛡 Security

* **Authentication:** `PyJWT` (`HS256` explicitly enforced) + `bcrypt` password hashing (8–72 UTF-8 bytes) — replaces legacy `python-jose` and unmaintained `passlib`.
* **Authorization:** `Depends(get_current_user)` on all protected API routes, least-privilege `viewer` role on self-signup, and `require_roles("admin", "analyst")` on audit logs.
* **Upload Hardening:** Filename sanitization, resolved path containment check, 20 MB upload cap, PDF (`%PDF-`) / DOCX (`PK\x03\x04`) magic-byte validation, SHA-256 deduplication, and atomic rollback + file cleanup on failures.
* **HTTP & AI Guardrails:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict prompt-injection isolation treating document content as untrusted data.
* **Secrets Hygiene:** Root `.gitignore` excludes `.env`, `backend/venv/`, `backend/uploads/`, and `node_modules/`; template variables live in `backend/.env.example`.

---

## 🧪 Testing & CI/CD

Every push and pull request to `main` runs [.github/workflows/ci.yml](.github/workflows/ci.yml):

| Layer | Local Command | CI Check |
| :--- | :--- | :--- |
| **Backend Tests** | `cd backend && pytest -v` | Isolated in-memory SQLite + FastAPI `TestClient` |
| **Backend Lint** | `cd backend && ruff check app tests` | Ruff rules (`E`, `F`, `B`, `I`) |
| **Backend Security** | `cd backend && bandit -r app -ll` | Static security analysis |
| **Python Audit** | `cd backend && pip-audit -r requirements.txt` | Advisory dependency vulnerability scan |
| **Frontend Lint** | `cd frontend && npm run lint` | ESLint 10 + React Hooks rules |
| **Frontend Tests** | `cd frontend && npm test` | Vitest unit tests |
| **Frontend Build** | `cd frontend && npm run build` | Vite 8 production bundle |
| **Node Audit** | `cd frontend && npm audit --audit-level=high` | Dependency vulnerability scan |

---

<details>
<summary><strong>📂 Project Structure (click to expand)</strong></summary>

```text
RegulaMindAi-Production/
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── .gitignore
├── README.md
├── docs/assets/                    # Custom animated SVG banners & visuals
│   ├── hero-banner.svg
│   ├── workflow-pipeline.svg
│   └── footer-wave.svg
├── docker/
│   └── docker-compose.yml          # PostgreSQL 16 (:5433) & Qdrant (:6333)
├── backend/
│   ├── alembic/                    # Alembic migrations environment
│   ├── app/
│   │   ├── api/v1/endpoints/       # auth, documents, chat, comparisons, gap_analysis, dashboard, actions, audit_logs
│   │   ├── core/                   # config.py, security.py (PyJWT + bcrypt)
│   │   ├── db/session.py           # SQLAlchemy engine & Base
│   │   ├── models/                 # User, Role, Document, Chunk, Embedding, Compliance, Conversation, AuditLog
│   │   └── services/               # ingestion, embeddings, rag, comparison, compliance
│   ├── tests/                      # conftest.py, test_api.py, test_services.py
│   ├── pyproject.toml              # Ruff configuration
│   ├── pytest.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
└── frontend/
    ├── src/
    │   ├── api/                    # Axios client & API modules
    │   ├── layouts/MainLayout.jsx  # AppBar, avatar profile, theme toggle, sidebar
    │   ├── pages/                  # public (Login, Register) & user pages
    │   ├── routes/                 # AppRoutes, ProtectedRoute, routePaths
    │   ├── store/                  # Redux Toolkit slices (authSlice, uiSlice)
    │   ├── theme/                  # MUI Light/Dark theme
    │   └── __tests__/              # Vitest tests
    ├── eslint.config.js
    ├── package.json
    └── vite.config.js
```

</details>

---

<div align="center">

  Built with focus on **traceable AI**, **human-in-the-loop compliance**, and **production security**.

  <img src="docs/assets/footer-wave.svg" alt="Animated footer wave" width="100%" />

</div>
