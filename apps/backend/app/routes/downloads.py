from __future__ import annotations

from fastapi import APIRouter

from app.models.schemas import CancelRequest, DownloadEnqueueRequest, DownloadJob
from app.services.downloads import download_manager

router = APIRouter()


@router.get("/downloads", response_model=list[DownloadJob])
def list_downloads() -> list[DownloadJob]:
    return download_manager.list_jobs()


@router.post("/downloads/enqueue", response_model=DownloadJob)
def enqueue_download(req: DownloadEnqueueRequest) -> DownloadJob:
    return download_manager.enqueue(req)


@router.post("/downloads/cancel")
def cancel_download(req: CancelRequest) -> dict[str, str]:
    download_manager.cancel(req)
    return {"status": "cancelled"}
