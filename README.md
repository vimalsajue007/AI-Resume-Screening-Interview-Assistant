# HireLens — AI Resume Screening & Interview Assistant

An AI-powered web application for recruiters and HR teams to screen resumes, score candidates against job descriptions, generate interview questions, and produce hiring-ready candidate summaries.

**Stack:** FastAPI (Python) · React + Vite + Tailwind · SQLAlchemy (SQLite by default, MySQL-ready) · scikit-learn for matching/search · JWT auth with role-based access control.

---

## 1. Project Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) MySQL 8 if you don't want to use the default SQLite database

### Backend setup

**Windows (PowerShell):**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python seed.py          # creates a default HR login: hr@company.com / ChangeMe123!
uvicorn app.main:app --reload
```

**macOS / Linux:**
```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
python seed.py
uvicorn app.main:app --reload
```

The API is now running at `http://localhost:8000`. Interactive docs (Swagger UI) are at `http://localhost:8000/docs`.

### Frontend setup
```bash
cd frontend
npm install
cp .env.example .env      # Windows: Copy-Item .env.example .env
npm run dev
```
The app is now running at `http://localhost:5173`.

Log in with the seeded HR account (`hr@company.com` / `ChangeMe123!`), or register a new HR/Recruiter account from the UI.

### Switching to MySQL
By default `DATABASE_URL` points at a local SQLite file so the project runs with zero external setup. To use MySQL instead, set in `backend/.env`:
```
DATABASE_URL=mysql+pymysql://root:yourpassword@localhost:3306/resume_screening
```
Create the database first (`CREATE DATABASE resume_screening;`), then re-run `python seed.py` — SQLAlchemy will create all tables automatically.

---

## 2. Architecture Overview

```
┌─────────────────┐        REST/JSON + JWT        ┌──────────────────────┐
│   React (Vite)   │ ───────────────────────────▶ │   FastAPI backend     │
│  Tailwind UI     │ ◀─────────────────────────── │   (app/main.py)       │
└─────────────────┘                                └──────────┬───────────┘
                                                                │
                                   ┌────────────────────────────┼────────────────────────────┐
                                   ▼                            ▼                            ▼
                          app/routers/*.py           app/services/*.py            app/models/*.py
                         (HTTP layer, RBAC)      (resume parsing, matching,      (SQLAlchemy ORM,
                                                  semantic search, AI engine)      MySQL/SQLite)
```

- **Routers** (`app/routers`) hold only HTTP concerns: request validation (Pydantic schemas), auth dependency injection, and calling services.
- **Services** (`app/services`) hold all business logic, independent of FastAPI, so they're directly unit-testable:
  - `resume_parser.py` — extracts text/fields from PDF & DOCX resumes.
  - `matching.py` — skill-overlap + TF-IDF semantic similarity scoring.
  - `search.py` — TF-IDF-based semantic search across the candidate pool.
  - `ai_engine.py` — interview question & summary generation, pluggable between a local rule-based engine (default, no API key needed) and OpenAI.
- **Models** (`app/models`) are the SQLAlchemy ORM tables. **Schemas** (`app/schemas`) are the Pydantic request/response contracts — kept separate from ORM models so the API surface can evolve independently of the database schema.
- **Core** (`app/core`) holds cross-cutting concerns: password hashing/JWT (`security.py`) and the `get_current_user` / `require_roles` dependencies that implement RBAC.

This is a deliberately simple layered architecture (router → service → model) rather than full hexagonal/clean architecture, since the domain logic here doesn't need that level of indirection — but services have no FastAPI imports, so they could be lifted into a different web framework or a CLI/worker process without changes.

---

## 3. Database Design

| Table | Purpose |
|---|---|
| `users` | Registered HR/Recruiter accounts. `role` enum drives RBAC. |
| `candidates` | One row per uploaded resume: extracted name/email/phone/skills/experience/education, plus the raw extracted text (used for semantic search and matching) and a pointer to the stored resume file. |
| `jobs` | Job descriptions with required skills, experience requirement, location, employment type, and free-text description. |
| `evaluations` | Append-only history of every AI action (`match` / `summary` / `questions`) — who ran it, on which candidate/job, and the result. This is what powers the Evaluation History page and the analytics "most active users" metric. |

Relationships: a `Candidate` has many `Evaluation`s; a `Job` has many `Evaluation`s; both are deleted with `cascade="all, delete-orphan"` so deleting a candidate or job cleans up its evaluation history.

Skills are stored as comma-separated strings rather than a separate `skills` table — this keeps resume ingestion simple (skills are free-text extracted from unstructured documents, not selected from a fixed taxonomy) while still supporting substring filtering and overlap scoring. If you need strict skill taxonomies/autocomplete later, that's the first place to normalize into its own table.

---

## 4. AI Workflow

No external AI API key is required to run this project — every AI feature has a local, deterministic implementation:

1. **Resume parsing** (`resume_parser.py`): regex + a curated skills vocabulary extract name, email, phone, skills, experience, and education from PDF/DOCX text. No AI call needed here — this is the same approach production résumé parsers use for the structured-field layer.
2. **Matching** (`matching.py`): blends two signals into one explainable score:
   - **Skill overlap** (65% weight): required skills found vs. missing, directly explainable to a recruiter.
   - **Semantic similarity** (35% weight): TF-IDF cosine similarity between resume text and job description text, catching relevant experience that isn't a literal skill-keyword match.
3. **Interview questions & candidate summaries** (`ai_engine.py`): template-driven generation keyed off the candidate's extracted skills, experience, and (optionally) the selected job. Set `AI_PROVIDER=openai` and `OPENAI_API_KEY` in `.env` to delegate this step to the OpenAI Chat Completions API instead — the local engine remains as an automatic fallback if that call fails or returns malformed JSON.
4. **Semantic search** (`search.py`): builds a TF-IDF matrix over all candidate resume text on each query and ranks candidates by cosine similarity to the free-text query. This avoids needing a vector database for a dataset of this scale; swap in `sentence-transformers` embeddings + a vector index (e.g. FAISS) if the candidate pool grows large enough to need it.

Every AI action (`match`, `questions`, `summary`) is persisted to the `evaluations` table, which is what the Evaluation History page reads from.

---

## 5. API Documentation

Full interactive documentation is auto-generated by FastAPI at `/docs` (Swagger) and `/redoc`. Summary:

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register a new HR or Recruiter account |
| POST | `/auth/login` | — | Returns a JWT access token (form-encoded `username`/`password`) |
| POST | `/candidates/upload` | HR, Recruiter | Upload a PDF/DOCX resume; parses and stores it |
| GET | `/candidates` | Any | List/search candidates (`?skill=`, `?min_experience=`) |
| GET | `/candidates/{id}` | Any | Candidate profile + raw extracted text |
| DELETE | `/candidates/{id}` | HR | Delete a candidate and their resume file |
| POST | `/jobs` | HR | Create a job description |
| GET | `/jobs` | Any | List job descriptions |
| GET | `/jobs/{id}` | Any | Get one job description |
| PUT | `/jobs/{id}` | HR | Update a job description |
| DELETE | `/jobs/{id}` | HR | Delete a job description |
| POST | `/ai/match` | Any | Score a candidate against a job description |
| POST | `/ai/questions` | Any | Generate technical/scenario/behavioral interview questions |
| POST | `/ai/summary` | Any | Generate an overview, skill assessment, experience summary, and hiring recommendation |
| POST | `/ai/search` | Any | Semantic search across all candidate resumes |
| POST | `/ai/questions/stream` | Any | Streams interview questions as plain text (SSE-style chunked response) |
| POST | `/ai/summary/stream` | Any | Streams the candidate summary as plain text |
| GET | `/jobs/{id}/leaderboard` | Any | Resume ranking leaderboard for a job, sorted by match score |
| POST | `/candidates/{id}/invite` | Any | Compose/send an interview invitation email (dry-run if SMTP isn't configured) |
| GET | `/evaluations` | Any | Evaluation history (filterable by `candidate_id`/`job_id`) |
| GET | `/analytics` | HR | Dashboard metrics: totals, average match score, top skills, recent uploads, most active users |

**Roles:** `HR` can manage candidates and jobs, view analytics, and delete records. `Recruiter` can view candidates/jobs and generate AI reports (match/questions/summary/search), matching the assignment's role split.

---

## 6. Running Tests
```bash
cd backend
pytest -q
```
Tests cover auth (register/login/duplicate-email/wrong-password), job CRUD + RBAC enforcement, and the matching service's skill-overlap and semantic-similarity logic, using an isolated temporary SQLite database per run.

---

## 7. Deployment

### Docker Compose (backend + frontend + optional MySQL)
```bash
docker compose up --build
```
- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`
- MySQL (optional, if you switch `DATABASE_URL`): `localhost:3306`

### CI/CD
`.github/workflows/ci.yml` runs the backend test suite and the frontend production build on every push/PR to `main`.

### Manual production deployment
- Backend: run behind a process manager (e.g. `gunicorn -k uvicorn.workers.UvicornWorker app.main:app`) behind Nginx/a load balancer; set a strong `SECRET_KEY` and a real `DATABASE_URL`.
- Frontend: `npm run build` produces a static `dist/` folder servable from any static host or the included Nginx-based Dockerfile.
- Set `CORS_ORIGINS` to your real frontend origin in production.

---

## 8. Security Notes
- Passwords are hashed with bcrypt (`passlib`), never stored in plaintext.
- JWT access tokens carry the user id and role; all protected endpoints validate the token and re-fetch the user from the database (no trusting stale role claims past token expiry).
- RBAC is enforced server-side via the `require_roles(...)` dependency on every mutating/sensitive endpoint — the frontend hiding a button is a UX nicety, not a security boundary.
- Uploaded resumes are renamed to a random UUID on disk (the original filename is preserved only in the database) to avoid path traversal / filename collisions.
- Change `SECRET_KEY` and the seeded HR password before any real deployment.

---

## 9. Bonus Features Implemented
- ✅ **Resume ranking leaderboard** — `GET /jobs/{id}/leaderboard` ranks every candidate evaluated against a job by match score; the frontend shows it as a medal-ranked list with score dials, linked from each job card.
- ✅ **Semantic candidate search** — TF-IDF over resume text (`/ai/search`).
- ✅ **Email interview invitations** — `POST /candidates/{id}/invite` composes and (if `SMTP_HOST` is configured) sends an interview invitation email. With no SMTP server configured it runs in dry-run mode and returns the exact email that would be sent, so the feature is fully demoable without mail credentials.
- ✅ **Streaming AI responses** — `/ai/questions/stream` and `/ai/summary/stream` return `StreamingResponse` bodies that the frontend renders live, word by word, with a blinking cursor — the same mechanism you'd use to forward an OpenAI `stream=True` call.
- ✅ **Role-based permissions** — HR vs Recruiter, enforced server-side.
- ✅ **Docker setup** — backend, frontend, optional MySQL via `docker-compose.yml`.
- ✅ **CI/CD via GitHub Actions** — backend tests + frontend build on every push/PR.
- ✅ **Deployment instructions** — section 7 above.

All 8 bonus features are implemented.

---

## 10. Design System

The UI uses a royal violet palette with a left sidebar navigation:

| Token | Value | Use |
|---|---|---|
| `paper` | `#F8F6FC` | Page background (with a very subtle dot texture) |
| `surface` | `#FFFFFF` | Cards |
| `ink` | `#241C35` | Primary text |
| `primary` | `#7C3AED` (violet) | Primary actions, active nav state |
| `accent` | `#C026D3` (fuchsia) | Scores, key highlights, the leaderboard trophy |
| `success` / `danger` / `warn` | green / red / amber | Status states |

**Layout:** a fixed left sidebar (Dashboard / Candidates / Job Descriptions / History) on desktop, collapsing to a hamburger-triggered slide-in drawer on mobile.

**Typography:** Fraunces (a warm serif) for headings, Inter for body text, IBM Plex Mono for scores and numeric data — so match scores and stats read as *data* against the softer serif headings.

**Signature element:** the **screening dial** (`ScoreDial.jsx`) — a radial SVG gauge used everywhere a match score appears (candidate detail, leaderboard) instead of a plain percentage, reinforcing the idea of a candidate being "screened." A secondary motif, the **ticket-stub divider** (a dashed perforated line, see `.stub-divider` in `index.css`), separates a candidate's identity from their extracted details, echoing a resume being pulled from a stack for review.
