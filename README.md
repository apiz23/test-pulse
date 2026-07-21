# TestPulse — API Testing Dashboard

A self-hosted API testing tool (like a personal Postman) built to help track, run, and monitor API endpoint tests — built as prep for a Software Engineering internship focused on data testing and QA.

## Goal

Manage a list of API endpoints, run tests against them, log results over time, and detect changes/regressions in responses — to support data testing and test case documentation work during internship.

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui (component library), Framer Motion (for status/result animations)
- **Backend:** NestJS, TypeScript
- **Database:** Supabase (PostgreSQL, hosted) — accessed via `@supabase/supabase-js` client, no ORM
- **Package Manager:** pnpm (use pnpm for both frontend and backend)
- **HTTP Client (backend):** axios or native fetch for hitting external endpoints

## Project Structure

```
/frontend   → Next.js app
/backend    → NestJS app
```

Keep frontend and backend as separate apps/workspaces. Do not display or hardcode any API URLs in frontend code — use environment variables (.env) and never expose them in client-facing code or commits.

## Core Features (Build in Phases)

### Phase 1: Endpoint Manager (CRUD)

- Add/edit/delete API endpoint entries
- Each endpoint has: name, method (GET/POST/PUT/DELETE), URL, headers (JSON), body (JSON, optional)
- List view showing all saved endpoints
- Separate data-fetching and mutation logic into dedicated files/services (not inline in components) — keep actions/services separate from UI components for maintainability

### Phase 2: Test Runner

- "Run Test" button per endpoint
- Backend (NestJS) sends the actual HTTP request to the target endpoint
- Display result in frontend: status code, response time (ms), response body (formatted JSON)
- Color-coded result: green (2xx), yellow (3xx/4xx), red (5xx/failed)

### Phase 3: History & Assertions

- Save each test run to the database (timestamp, status code, response time, response body, pass/fail)
- Allow setting "expected" values per endpoint (expected status code, expected field/value in response)
- Auto pass/fail comparison against expected values
- History log view per endpoint (list of past runs, filterable by date/status)

### Phase 4: Diff Checker & Export (stretch goal)

- Compare latest response body against the previous run, highlight differences (useful for regression testing)
- Export test results/history to PDF or Excel

## Database Schema (initial draft)

Create these tables directly in Supabase (via Table Editor or SQL Editor — no ORM/migration tool needed).

```sql
create table tp_endpoints (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  method text not null, -- GET, POST, PUT, DELETE
  url text not null,
  headers jsonb,
  body jsonb,
  expected_status_code int,
  expected_response_field text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

create table tp_test_runs (
  id uuid primary key default gen_random_uuid(),
  endpoint_id uuid references tp_endpoints(id) on delete cascade,
  status_code int,
  response_time_ms int,
  response_body jsonb,
  passed boolean,
  run_at timestamp default now()
);
```

## Prerequisites

- Node.js (LTS version)
- pnpm installed globally
- A Supabase project (free tier) — create tables via the SQL Editor using the schema below
- Git

## Environment Variables

Create `.env` files in both `/frontend` and `/backend` (never commit these).

**`/backend/.env`**

```
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
PORT=4000
```

Note: the backend uses the **service role key** (kept server-side only) so it can bypass Row Level Security for internal CRUD operations. Never expose this key to the frontend.

**`/frontend/.env.local`**

```
NEXT_PUBLIC_API_BASE_URL="http://localhost:4000"
```

Note: keep the actual API URL out of any UI text, logs, or client-visible output — only reference it via the env variable. The frontend talks to the NestJS backend only, never directly to Supabase.

## Setup & Run (target commands)

```bash
# Backend
cd backend
pnpm install
pnpm start:dev

# Frontend
cd frontend
pnpm install
pnpm dev
```

- Backend runs on `http://localhost:4000`
- Frontend runs on `http://localhost:3000`

## Suggested Scripts (backend `package.json`)

- `start:dev` — run NestJS in watch mode
- `build` — production build

## Suggested Scripts (frontend `package.json`)

- `dev` — run Next.js dev server
- `build` — production build
- `lint` — run ESLint

## Roadmap Summary

| Phase | Feature                 | Status      |
| ----- | ----------------------- | ----------- |
| 1     | Endpoint Manager (CRUD) | Done |
| 2     | Test Runner             | Done |
| 3     | History & Assertions    | Done |
| 4     | Diff Checker & Export   | Done (CSV export, not PDF/Excel) |

## Design/UX Notes

- Use Tailwind CSS for all styling (no plain CSS files); use shadcn/ui components (button, input, select, card, badge, etc.) instead of hand-rolled equivalents
- Use Framer Motion for subtle transitions when a test runs and result updates
- Clean, dashboard-style layout: sidebar or top nav for endpoint list, main panel for test details/history
- Mobile-friendly is a bonus but not required (primary use is desktop/laptop)

## Coding Conventions

- TypeScript strict mode on both frontend and backend
- Separate concerns: UI components ≠ data-fetching logic ≠ business logic
- All Supabase queries live in backend service files only — never call Supabase directly from controllers or from the frontend
- Use pnpm workspaces if setting up as a monorepo (optional, ask before deciding structure)
- Never commit .env files or expose API keys/URLs/service role keys in code

## Out of Scope (for now)

- User authentication/multi-user support
- AI-based test case generation (may be added later as a separate module)
- CI/CD integration

## First Task for Claude Code

Scaffold Phase 1 only:

1. Initialize `/frontend` (Next.js + TS + Tailwind) and `/backend` (NestJS + TS) as separate apps
2. In `/backend`, set up a Supabase client service (using `@supabase/supabase-js`) that wraps calls to the `endpoints` table
3. Build backend CRUD endpoints for `endpoints` (NestJS controller + service, service logic separated from controller — controller should not talk to Supabase directly)
4. Build frontend pages: list of endpoints, add/edit form, delete action — using Tailwind, with data-fetching logic in a separate `actions`/`services` file, not inline in components
5. Confirm structure and get approval before moving to Phase 2
