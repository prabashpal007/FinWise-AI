from collections import defaultdict, deque
from contextlib import asynccontextmanager
import os
from threading import Lock
from time import monotonic
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from app.api import education, guardian, intelligence, ledger, privacy
from app.core.db import Base, MODE, engine, load_models
from app.security.body_limit import BodyLimit


@asynccontextmanager
async def lifespan(app):
    load_models()
    if MODE == "demo":
        Base.metadata.create_all(engine)
    yield


app = FastAPI(title="FinWise AI", version="1.0", lifespan=lifespan)
app.add_middleware(BodyLimit)
api = "/api/v1"
for routes in (
    ledger.router,
    privacy.router,
    education.router,
    guardian.router,
    intelligence.router,
):
    app.include_router(routes, prefix=api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(","),
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
_limit = defaultdict(deque)
_guard = Lock()


@app.middleware("http")
async def protect(request: Request, call_next):
    host = request.client.host if request.client else "unknown"
    # Ignore spoofable forwarded headers. Edge/multi-worker throttling belongs at the gateway.
    now = monotonic()
    if request.url.path.startswith(api):
        key = (host, "auth" if request.url.path == api + "/auth/demo" else "api")
        cap = 25 if key[1] == "auth" else 300
        with _guard:
            if len(_limit) > 4096:
                for item in [
                    k for k, q in _limit.items() if not q or q[-1] <= now - 60
                ]:
                    _limit.pop(item, None)
            bucket = _limit[key]
            while bucket and bucket[0] <= now - 60:
                bucket.popleft()
            if len(bucket) >= cap:
                return JSONResponse(
                    {"detail": "Too many requests. Try again shortly."},
                    429,
                    headers={"Retry-After": "60"},
                )
            bucket.append(now)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@app.exception_handler(IntegrityError)
async def conflict(_, exc):
    return JSONResponse({"detail": "Record conflicts with an existing entry"}, 409)


@app.exception_handler(SQLAlchemyError)
async def db_error(_, exc):
    return JSONResponse({"detail": "Database temporarily unavailable"}, 503)


@app.exception_handler(RequestValidationError)
async def invalid(_, exc):
    return JSONResponse(
        {
            "detail": "Check the submitted fields",
            "fields": [
                {"field": ".".join(map(str, e["loc"])), "reason": e["type"]}
                for e in exc.errors()
            ],
        },
        422,
    )


@app.get("/health", tags=["Operations"])
def health():
    return {"status": "ok", "mode": MODE}


@app.get("/ready", tags=["Operations"])
def ready():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
        if set(Base.metadata.tables) - set(inspect(conn).get_table_names()):
            return JSONResponse({"status": "schema_missing"}, 503)
    return {"status": "ready"}
