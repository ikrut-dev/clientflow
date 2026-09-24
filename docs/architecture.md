# Architecture

One repository, two applications, one database.

- `apps/web/src/app`: routing and page composition.
- `apps/web/src/features`: project, task, session, and review flows.
- `apps/web/src/components/ui`: shared accessible primitives.
- `apps/api/app/routers`: HTTP endpoints and application workflows.
- `apps/api/app/access.py`: workspace and client ownership checks.
- `apps/api/app/models.py`: persistence; `schemas.py`: API boundaries.

The browser calls `/api` on the same origin. Next.js proxies requests to FastAPI. TanStack Query owns remote state; component state holds only local UI choices and drafts. Server components define route boundaries and metadata. The authenticated workspace is interactive and uses client-side queries; it is not an SEO surface.

FastAPI owns permissions and status transitions. A client can see only projects assigned to them. Every nested task and comment operation first resolves the visible project. Unauthorized resource IDs return 404. Managers can deliver work, but approval belongs to the client.

Task updates use an atomic `UPDATE … WHERE version = expected_version`. A stale edit returns 409. The status change and its activity entry share one transaction. Aggregate task counts are fetched in one grouped query, rather than once per project.

Authentication uses random session tokens in HttpOnly cookies. Only token hashes are stored in PostgreSQL. Sessions expire and are revoked on logout. Writes require a custom header and validate the Origin header. Passwords use Argon2. Demo role switching is restricted to demo workspaces.

Demo sessions expire after 24 hours. Run `uv run python -m app.cli prune-demo` daily to delete demo workspaces older than two days. Production uses PostgreSQL with cascading foreign keys; the fast test suite uses in-memory SQLite, with a separate PostgreSQL integration path in CI.

The small built-in limiter is per process and direct peer. Behind Next.js it effectively limits the proxy as a whole. Public hosting should enforce rate limits at its trusted edge before scaling replicas.

No background workers or realtime transport are needed for this scope. Query invalidation refreshes related screens after writes; focus refetch catches changes made in another tab.
