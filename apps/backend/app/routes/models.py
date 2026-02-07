from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import LocalModel
from app.services.models import list_local_models

router = APIRouter()


@router.get("/models/local", response_model=list[LocalModel])
def local_models() -> list[LocalModel]:
    return list_local_models()
