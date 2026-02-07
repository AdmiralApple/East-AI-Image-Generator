from __future__ import annotations

import random
from datetime import datetime
from pathlib import Path
from typing import Dict, Tuple

from fastapi import HTTPException

from app.config import settings
from app.models.schemas import GenerationRequest, GenerationResponse, GenerationImage
from app.utils.paths import outputs_dir_for_today

try:  # optional heavy deps
    import torch
    from diffusers import StableDiffusionXLPipeline

    _GENERATION_AVAILABLE = True
except Exception:  # noqa: BLE001
    torch = None  # type: ignore
    StableDiffusionXLPipeline = None  # type: ignore
    _GENERATION_AVAILABLE = False

_PIPELINE_CACHE: Dict[str, StableDiffusionXLPipeline] = {}


def _device() -> str:
    if torch and torch.cuda.is_available():
        return "cuda"
    return "cpu"


def _adjust_size(width: int, height: int) -> Tuple[int, int]:
    width = max(64, (width // 8) * 8)
    height = max(64, (height // 8) * 8)
    if _device() == "cpu":
        width = min(width, 1024)
        height = min(height, 1024)
    return width, height


def _load_pipeline(model_path: Path) -> StableDiffusionXLPipeline:
    key = str(model_path)
    if key in _PIPELINE_CACHE:
        return _PIPELINE_CACHE[key]
    if not _GENERATION_AVAILABLE:
        raise HTTPException(status_code=501, detail="Diffusers/torch not installed in backend environment")
    if not model_path.exists():
        raise HTTPException(status_code=404, detail=f"Model path not found: {model_path}")

    dtype = torch.float16 if _device() == "cuda" else torch.float32
    if model_path.is_file():
        pipe = StableDiffusionXLPipeline.from_single_file(
            str(model_path),
            torch_dtype=dtype,
            use_safetensors=True,
        )
    else:
        pipe = StableDiffusionXLPipeline.from_pretrained(
            str(model_path),
            torch_dtype=dtype,
            use_safetensors=True,
            resume_download=True,
        )
    if _device() == "cuda":
        pipe = pipe.to("cuda")
    else:
        pipe = pipe.to("cpu")
    pipe.set_progress_bar_config(disable=True)
    _PIPELINE_CACHE[key] = pipe
    return pipe


def generate(req: GenerationRequest) -> GenerationResponse:
    if not _GENERATION_AVAILABLE:
        raise HTTPException(status_code=501, detail="Install torch and diffusers to enable generation")

    model_path = Path(req.model_path)
    pipe = _load_pipeline(model_path)
    width, height = _adjust_size(req.width, req.height)
    seed = req.seed if req.seed != -1 else random.randint(0, 2**32 - 1)
    generator = torch.Generator(device=_device()).manual_seed(seed)

    output_dir = outputs_dir_for_today()
    output_dir.mkdir(parents=True, exist_ok=True)

    with torch.inference_mode():
        result = pipe(
            prompt=req.prompt,
            negative_prompt=req.negative,
            width=width,
            height=height,
            num_inference_steps=req.steps,
            guidance_scale=req.cfg,
            generator=generator,
            num_images_per_prompt=req.batch,
        )
        images = result.images

    saved_images: list[GenerationImage] = []
    timestamp = datetime.utcnow().strftime("%Y%m%dT%H%M%S")
    for idx, image in enumerate(images):
        filename = f"gen_{timestamp}_{idx}.{req.format}"
        dest = output_dir / filename
        image.save(dest, format=req.format.upper())
        metadata = {
            "prompt": req.prompt,
            "negative": req.negative,
            "cfg": req.cfg,
            "steps": req.steps,
            "seed": seed,
            "width": width,
            "height": height,
            "model_path": str(model_path),
            "timestamp": timestamp,
        }
        saved_images.append(
            GenerationImage(path=str(dest), seed=seed, format=req.format, metadata=metadata)
        )

    return GenerationResponse(used_seed=seed, width=width, height=height, images=saved_images)
