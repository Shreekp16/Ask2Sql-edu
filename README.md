<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,100:6366f1&height=190&section=header&text=Ask2SQL%20Edu&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=36&desc=Ask%20your%20student%20database%20in%20plain%20English&descAlignY=58&descSize=18" />

# Ask2SQL Edu
Natural language to SQL for student performance analytics (FastAPI, SQLAlchemy, SQLGlot, Groq, React).

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![SQLGlot](https://img.shields.io/badge/SQLGlot-6366F1?style=for-the-badge)](https://github.com/tobymao/sqlglot)
[![Groq](https://img.shields.io/badge/Groq-LLM-F55036?style=for-the-badge)](https://groq.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org)
[![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://render.com)

**Ask a question → get validated SQL → see a dashboard.**

[Live Demo](#-live-demo) · [Architecture](#-architecture) · [Features](#-features) · [API](#-api) · [Setup](#-local-setup) · [Deploy](#-deploy-on-render) · [Security](#-security-and-limitations)

</div>

---

## 🚀 Live Demo

| | Link |
|---|---|
| 🌐 Frontend | https://ask2sql-edu-frontend.onrender.com |
| ⚙️ Backend | https://ask2sql-edu-backend.onrender.com |
| 📘 Swagger | https://ask2sql-edu-backend.onrender.com/docs |
| ❤️ Health | https://ask2sql-edu-backend.onrender.com/health |

*On Render's free plan the first request after idle can take up to a minute.*

## 🎯 Overview

Ask2SQL lets non-technical users query student marks in plain English. An LLM (Groq) writes the SQL, a SQLGlot-based safety layer validates it, and an AI UI planner turns the result into KPI cards, charts and tables. The generated SQL is always shown.

## 🏗 Architecture

```mermaid
flowchart LR
    Q["Question"] --> FE["React UI"] -->|"POST /api/query"| API["FastAPI"]
    API --> S["Schema + dialect<br/>aware prompt"] --> LLM["Groq LLM → SQL"]
    LLM --> V["SQLGlot validator"]
    V -->|rejected| E["Structured error"]
    V --> P["Permission layer"] --> X["Executor<br/>timeout · row cap · read-only"]
    X --> DB[("SQLite")]
    DB --> U["AI UI planner"] --> D["Open UI DSL"] --> R["React renderer<br/>KPIs · charts · tables"]
```

| Stage | Module (`backend/app/`) |
|---|---|
| Orchestration | `pipeline.py` |
| Schema, dialect, prompt, LLM | `text_to_sql/` |
| Parse, validate, authorise, execute | `sql_engine/` |
| Dashboard plan + DSL | `open_ui/` |
| Auth, confirmations, audit log | `security/` |

## ✨ Features

**Implemented and tested** (46 SQL constructs, each validated *and* executed on a temporary database)
- Schema-aware prompts from the live DB (tables, columns, PK/FK, real sample values) with one self-correction retry
- `SELECT`, `WHERE`, `LIKE`, `IN`, `BETWEEN`, aggregates, `GROUP BY` / `HAVING`
- `INNER` / `LEFT` / `RIGHT` / `FULL` / `CROSS` / self joins
- Subqueries, `EXISTS`, `UNION`, `CASE WHEN`, CTEs (incl. recursive)
- Window functions: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, `PARTITION BY`, running totals, moving averages, `PERCENT_RANK`
- SQLGlot AST validation, read-only execution, timeout and row limit, execution metadata
- Dashboards: KPI cards, bar / horizontal bar / line / pie charts, tables, tabs, with a rule-based fallback if the LLM plan is unusable
- Query history (last 8 in the browser session)

**Backend only (no UI yet):** SQL review/edit endpoint, role-based writes with confirmation and audit log (off by default).
**Not live-tested:** PostgreSQL and MySQL (dialect rules exist; only SQLite has been run).

## 🛠 Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, TanStack Query + Table, Recharts
- **Backend:** Python, FastAPI, SQLAlchemy 2, Pydantic 2, Alembic, SQLGlot, Faker
- **AI:** Groq API (default `openai/gpt-oss-120b`)
- **Database:** SQLite · **Tests:** pytest · **Deploy:** Render, GitHub

## 📡 API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` · `/health` | Info and health check |
| `GET` | `/students` | Marks joined across tables |
| `POST` | `/query` · `/api/query` | Question → SQL → dashboard |
| `POST` | `/query/sql` | Validate and run reviewed SQL |
| `POST` | `/query/confirm` | Confirm a write (disabled by default) |
| `GET` | `/schema` · `/auth/me` | Live schema · current role and mode |
| `GET` | `/docs` | Swagger UI |

```json
// POST /api/query
{ "question": "Show top 10 students by marks" }
```

```json
{
  "question": "Show top 10 students by marks",
  "generated_sql": "SELECT s.student_name, ROUND(AVG(m.marks), 2) AS average_marks FROM students s JOIN student_marks m ON ... LIMIT 10",
  "dialect": "sqlite",
  "execution_ms": 0.56,
  "columns": [{ "name": "student_name", "type": "text" }, { "name": "average_marks", "type": "number" }],
  "result": [{ "student_name": "Brian Ramirez", "average_marks": 91.27 }, "..."],
  "ui_plan": { "layout": "dashboard", "components": ["KPI", "HorizontalBarChart", "Table"] },
  "open_ui_dsl": "kpiCard = Card([...])\n...\nroot = Stack([...])"
}
```

| Field | Meaning |
|---|---|
| `generated_sql` / `executed_sql` | SQL from the LLM / the validated, normalised SQL that actually ran |
| `dialect`, `execution_ms` | SQL dialect and execution time |
| `validation`, `execution` | Validation result; status, row count, truncation |
| `columns`, `result` | Column names with types; rows |
| `ui_plan`, `open_ui_dsl` | Validated dashboard plan; DSL the React renderer draws |

Errors are always JSON: `400` bad input/DB error · `403` not permitted · `422` failed validation · `502` LLM unavailable · `504` timeout.

## 💻 Local Setup

Needs Python 3.12, Node.js 18+, Git and a [Groq API key](https://console.groq.com). Run from the project root.

```bash
# Backend
git clone https://github.com/<your-username>/<your-repo>.git && cd <your-repo>
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # set GROQ_API_KEY inside
alembic upgrade head                                  # create / migrate the schema
python -m backend.app.database.seed                   # seed sample data if empty
uvicorn backend.app.main:app --reload --port 8000     # Swagger: http://localhost:8000/docs
```

```bash
# Frontend (new terminal)
cd frontend && npm install && npm run dev             # http://localhost:4173
```

Tests: `pip install -r requirements-dev.txt && pytest`

## 🔐 Environment Variables

| Variable | Where | Notes |
|---|---|---|
| `GROQ_API_KEY` | backend | `your_groq_api_key` — never commit it |
| `CORS_ORIGINS` | backend | Frontend URL(s), e.g. `https://ask2sql-edu-frontend.onrender.com` |
| `EXECUTION_MODE` | backend | `read_only` (default) · `data_modification` · `admin` |
| `QUERY_TIMEOUT_SECONDS`, `MAX_RESULT_ROWS` | backend | Default `10`, `1000` |
| `VITE_API_URL` | frontend (build time) | `http://localhost:8000` locally; the **deployed backend URL** in production |

Full list in `.env.example`.

## ☁️ Deploy on Render

**Backend — Web Service:** root = repo root · build `pip install -r requirements.txt` · start `bash scripts/start.sh` · health check `/health` · set `GROQ_API_KEY`, `CORS_ORIGINS`, `PYTHON_VERSION=3.12.3`.

**Frontend — Static Site:** root `frontend` · build `npm ci && npm run build` · publish `dist` · set `VITE_API_URL=https://ask2sql-edu-backend.onrender.com` (no trailing slash).

After changing `VITE_API_URL`, redeploy the frontend with **Clear build cache & deploy**. A [`render.yaml`](render.yaml) blueprint is included. Render's free filesystem is not persistent, which is fine in read-only mode.

## 🧪 Advanced SQL Questions

Results depend on the schema and SQL dialect. All 10 have been checked to run on this schema.

1. Find the top 3 students in each class based on average marks.
2. Calculate subject-wise marks and class averages using PARTITION BY.
3. Find students scoring above 80 in at least 3 subjects.
4. Rank students within each class using DENSE_RANK.
5. Calculate percentile rankings using PERCENT_RANK.
6. Compare current and previous subject marks using LAG.
7. Find pairs of students in the same class with similar average marks.
8. Find the highest-scoring student in each subject and class.
9. Identify students performing above their class average in at least 75% of subjects.
10. Calculate cumulative marks using SUM OVER and PARTITION BY.

## 🛡 Security and Limitations

LLM SQL is treated as untrusted: SQLGlot AST validation (single `SELECT`, real tables/columns, no dangerous functions or system tables, dialect check) → SQL regenerated from the AST → server-side permission mode → read-only session, timeout and row cap. API keys stay in environment variables and errors never include stack traces. Writes are off by default; if enabled they need a role, a confirmation step, a transaction and an audit record.

- Not security-audited; use a database user with `SELECT`-only rights in production.
- Valid SQL is not always the *right* SQL, so check the displayed query.
- Only SQLite is tested live; test coverage is partial (SQL generation only so far).
- No SQL editor or write-confirmation dialog in the UI yet.

## 🔮 Future Improvements

PostgreSQL/MySQL testing · SQL editor with syntax highlighting · full test suite and CI · proper authentication (OIDC/JWT) · query caching · CSV/PDF export · query explanation · conversational follow-ups · monitoring.

## 📫 Connect With Me

<div align="center">

<a href="mailto:shreenathkp16@gmail.com">
  <img src="https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white"/>
</a>

<a href="https://www.linkedin.com/in/shreenath-pangal-82b4103a8">
  <img src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white"/>
</a>

<a href="https://github.com/Shreekp16">
  <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white"/>
</a>

<a href="https://shreenath-pangal.netlify.app/">
  <img src="https://img.shields.io/badge/Portfolio-00C7B7?style=for-the-badge&logo=googlechrome&logoColor=white"/>
</a>

</div>

---

<div align="center">

### ⭐ Thanks for Visiting My Profile!

*If you like my work, consider giving a ⭐ to my repositories.*

</div>

<div align="center"><img src="https://capsule-render.vercel.app/api?type=waving&color=0:6366f1,100:0f172a&height=100&section=footer" /></div>
