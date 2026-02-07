from __future__ import annotations

from fastapi import APIRouter

from app.config import settings
from app.models.schemas import HealthResponse

try:
    import torch
except Exception:  # noqa: BLE001
    torch = None  # type: ignore

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    device = "cuda" if torch and torch.cuda.is_available() else "cpu"
    torch_info = {
        "available": bool(torch),
        "cuda": torch.cuda.is_available() if torch else False,
        "version": torch.__version__ if torch else None,
    }
    return HealthResponse(
        status="ok",
        device=device,
        torch=torch_info,
        models_path=str(settings.models_path),
        outputs_path=str(settings.outputs_path),
    )
