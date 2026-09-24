import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routers import auth, projects, reports, tasks

app = FastAPI(
    title="ClientFlow API", version="1.0.0", docs_url="/api/docs", openapi_url="/api/openapi.json"
)
for router in (auth.router, projects.router, tasks.router, reports.router):
    app.include_router(router, prefix="/api")

buckets: dict[str, deque] = defaultdict(deque)
lock = Lock()


@app.middleware("http")
async def request_guards(request: Request, call_next):
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        origin = request.headers.get("origin")
        if request.headers.get("x-clientflow") != "web" or (
            origin and origin != get_settings().app_origin
        ):
            return JSONResponse({"detail": "Request origin is not allowed."}, status_code=403)
        if request.url.path in {"/api/auth/demo", "/api/auth/login"} or request.url.path.endswith(
            "/summary"
        ):
            # The app sits behind Next.js; only trust the direct peer, never a client-supplied IP header.
            key = f"{request.client.host if request.client else 'unknown'}:{request.url.path}"
            timestamp = time.monotonic()
            with lock:
                bucket = buckets[key]
                while bucket and bucket[0] < timestamp - 60:
                    bucket.popleft()
                if len(bucket) >= 20:
                    return JSONResponse(
                        {"detail": "Too many requests. Try again in a minute."},
                        status_code=429,
                        headers={"Retry-After": "60"},
                    )
                bucket.append(timestamp)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok"}
