# ClientFlow

A shared workspace for client projects, requests, feedback, and approvals.

## Screenshots

<p align="center">
  <img src="docs/login.png" width="46%" alt="Login" />
  <img src="docs/overview.png" width="46%" alt="Workspace overview" />
</p>
<p align="center">
  <img src="docs/project.png" width="46%" alt="Project view" />
  <img src="docs/mobile.png" width="46%" alt="Mobile navigation" />
</p>

## Run

```sh
cp .env.example .env
docker compose up --build
```

Open **http://localhost:3000** and choose **Explore the demo**. Each visit creates an isolated workspace. Switch between manager and client from the sidebar to try the full approval flow.

## Stack

Next.js 16, React 19, TypeScript, TanStack Query, React Hook Form, Zod, Tailwind CSS, Radix UI, FastAPI, SQLAlchemy, PostgreSQL, Alembic.

- Managers create projects and move work through delivery.
- Clients submit requests, leave feedback, approve work, or ask for changes.
- Versioned task updates prevent concurrent edits from silently overwriting each other.
- Project updates use OpenAI when configured, with an editable template available without a key.

## Development

Requires Node 22+, Python 3.12+, uv, and PostgreSQL.

```sh
npm ci
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
docker compose up -d db
cd apps/api
uv sync --frozen
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

In another terminal, run `npm run dev` from the repository root. API docs: http://localhost:3000/api/docs.

```sh
npm run lint
npm run typecheck
npm run build
cd apps/api && uv run pytest
```

With both apps running: `npx playwright install chromium && npm run test:e2e` from the root. Tests cover tenant isolation, permissions, request-to-approval, conflicting updates, comments, session revocation, and mobile navigation.

See [architecture](docs/architecture.md) and [deployment](docs/deployment.md) for the few decisions that matter.
