from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import downloads, generation, health, models


def _normalized_prefix(prefix: str) -> str:
    prefix = (prefix or "").strip()
    if not prefix:
        return ""
    prefix = prefix.rstrip("/")
    if not prefix.startswith("/"):
        prefix = "/" + prefix
    return prefix

app = FastAPI(title="LocalAI Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prefix = _normalized_prefix(settings.api_prefix)

app.include_router(health.router, prefix=prefix)
app.include_router(models.router, prefix=prefix)
app.include_router(downloads.router, prefix=prefix)
app.include_router(generation.router, prefix=prefix)


@app.get("/")
def root() -> dict[str, str]:
    return {"status": "ok"}
