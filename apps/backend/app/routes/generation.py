from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import GenerationRequest, GenerationResponse
from app.services import generation

router = APIRouter()


@router.post("/generate", response_model=GenerationResponse)
def generate(req: GenerationRequest) -> GenerationResponse:
    return generation.generate(req)
