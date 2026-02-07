from __future__ import annotations

from datetime import datetime
from enum import Enum
from pathlib import Path
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field, HttpUrl


class SourceEnum(str, Enum):
    civitai = "civitai"
    huggingface = "huggingface"
    manual = "manual"


class GenerationImage(BaseModel):
    path: str
    seed: int
    format: str
    metadata: dict[str, Any]


class GenerationRequest(BaseModel):
    prompt: str = Field(..., description="Positive prompt")
    negative: str = Field("", description="Negative prompt")
    width: int = Field(1024, description="Image width")
    height: int = Field(1024, description="Image height")
    steps: int = Field(30, description="Sampling steps")
    cfg: float = Field(6.5, description="CFG scale")
    seed: int = Field(-1, description="-1 for random seed")
    batch: int = Field(1, description="Number of images to generate")
    format: Literal["png", "jpg"] = Field("png")
    model_path: str = Field(..., description="Path to the model directory or file")


class GenerationResponse(BaseModel):
    used_seed: int
    width: int
    height: int
    images: list[GenerationImage]


class DownloadStatus(str, Enum):
    queued = "queued"
    downloading = "downloading"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class DownloadEnqueueRequest(BaseModel):
    url: HttpUrl | str
    source: SourceEnum = SourceEnum.manual
    model_id: str
    model_name: str
    version: str | None = None
    filename: str
    expected_size: Optional[int] = None


class DownloadJob(BaseModel):
    id: str
    url: str
    destination: str
    status: DownloadStatus
    progress: float = 0.0
    downloaded_bytes: int = 0
    total_bytes: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    error: Optional[str] = None
    source: SourceEnum = SourceEnum.manual
    model_id: str | None = None
    model_name: str | None = None
    version: str | None = None
    filename: str | None = None


class CancelRequest(BaseModel):
    job_id: str


class LocalModelFile(BaseModel):
    name: str
    path: str
    size: int


class LocalModel(BaseModel):
    id: str
    source: SourceEnum
    name: str
    version: str | None = None
    files: list[LocalModelFile]
    tags: list[str] = Field(default_factory=list)
    metadata_path: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    device: str
    torch: dict[str, Any]
    models_path: str
    outputs_path: str
