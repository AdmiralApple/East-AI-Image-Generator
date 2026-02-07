from __future__ import annotations

import datetime as _dt
import re
from pathlib import Path

from app.config import settings

_slug_regex = re.compile(r"[^a-zA-Z0-9._-]+")


def slugify(value: str) -> str:
    clean = _slug_regex.sub("-", value.strip())
    return clean.strip("-").lower() or "model"


def ensure_model_path(source: str, model_name: str, version: str | None, filename: str) -> Path:
    """Return destination path for a model file and ensure directories exist."""
    safe_model = slugify(model_name)
    safe_version = slugify(version) if version else "default"
    dest = settings.models_path / source / safe_model / safe_version
    dest.mkdir(parents=True, exist_ok=True)
    return dest / filename


def outputs_dir_for_today() -> Path:
    """Return today's output directory, ensuring it exists."""
    date_part = _dt.datetime.now().strftime("%Y-%m-%d")
    dest = settings.outputs_path / date_part
    dest.mkdir(parents=True, exist_ok=True)
    return dest
