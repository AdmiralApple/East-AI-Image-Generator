from __future__ import annotations

import json
import threading
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Dict

import requests

from app.models.schemas import (
    CancelRequest,
    DownloadEnqueueRequest,
    DownloadJob,
    DownloadStatus,
    SourceEnum,
)
from app.utils.paths import ensure_model_path


@dataclass
class DownloadJobRecord:
    id: str
    url: str
    destination: Path
    status: DownloadStatus = DownloadStatus.queued
    progress: float = 0.0
    downloaded_bytes: int = 0
    total_bytes: int | None = None
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    error: str | None = None
    source: SourceEnum = SourceEnum.manual
    model_id: str | None = None
    model_name: str | None = None
    version: str | None = None
    filename: str | None = None
    cancel_event: threading.Event = field(default_factory=threading.Event)

    def to_model(self) -> DownloadJob:
        return DownloadJob(
            id=self.id,
            url=self.url,
            destination=str(self.destination),
            status=self.status,
            progress=self.progress,
            downloaded_bytes=self.downloaded_bytes,
            total_bytes=self.total_bytes,
            created_at=datetime.fromtimestamp(self.created_at),
            updated_at=datetime.fromtimestamp(self.updated_at),
            error=self.error,
            source=self.source,
            model_id=self.model_id,
            model_name=self.model_name,
            version=self.version,
            filename=self.filename,
        )


class DownloadManager:
    def __init__(self) -> None:
        self.jobs: Dict[str, DownloadJobRecord] = {}
        self.lock = threading.Lock()

    def enqueue(self, req: DownloadEnqueueRequest) -> DownloadJob:
        destination = ensure_model_path(req.source.value, req.model_name, req.version, req.filename)
        job = DownloadJobRecord(
            id=str(uuid.uuid4()),
            url=str(req.url),
            destination=destination,
            source=req.source,
            model_id=req.model_id,
            model_name=req.model_name,
            version=req.version,
            filename=req.filename,
            total_bytes=req.expected_size,
        )
        with self.lock:
            self.jobs[job.id] = job
        thread = threading.Thread(target=self._download, args=(job,), daemon=True)
        thread.start()
        return job.to_model()

    def list_jobs(self) -> list[DownloadJob]:
        with self.lock:
            return [job.to_model() for job in self.jobs.values()]

    def cancel(self, req: CancelRequest) -> None:
        with self.lock:
            job = self.jobs.get(req.job_id)
            if not job:
                return
            job.cancel_event.set()
            job.status = DownloadStatus.cancelled
            job.updated_at = time.time()

    def _download(self, job: DownloadJobRecord) -> None:
        job.status = DownloadStatus.downloading
        job.updated_at = time.time()
        job.destination.parent.mkdir(parents=True, exist_ok=True)
        try:
            with requests.get(job.url, stream=True, timeout=30) as response:
                response.raise_for_status()
                total = int(response.headers.get("Content-Length") or 0)
                if total:
                    job.total_bytes = total
                downloaded = 0
                with open(job.destination, "wb") as f:
                    for chunk in response.iter_content(chunk_size=1024 * 1024):
                        if job.cancel_event.is_set():
                            job.status = DownloadStatus.cancelled
                            job.updated_at = time.time()
                            return
                        if not chunk:
                            continue
                        f.write(chunk)
                        downloaded += len(chunk)
                        job.downloaded_bytes = downloaded
                        job.progress = (downloaded / total) if total else 0.0
                        job.updated_at = time.time()
            job.status = DownloadStatus.completed
            job.progress = 1.0
            job.updated_at = time.time()
            self._write_manifest(job)
        except Exception as exc:  # noqa: BLE001
            job.status = DownloadStatus.failed
            job.error = str(exc)
            job.updated_at = time.time()

    def _write_manifest(self, job: DownloadJobRecord) -> None:
        manifest = {
            "id": job.model_id,
            "name": job.model_name,
            "version": job.version,
            "source": job.source.value,
            "filename": job.filename,
            "downloaded_at": time.time(),
            "url": job.url,
        }
        manifest_path = job.destination.parent / "manifest.json"
        try:
            if manifest_path.exists():
                data = json.loads(manifest_path.read_text())
                if isinstance(data, list):
                    data.append(manifest)
                else:
                    data = [data, manifest]
            else:
                data = [manifest]
            manifest_path.write_text(json.dumps(data, indent=2))
        except Exception:
            manifest_path.write_text(json.dumps([manifest], indent=2))


download_manager = DownloadManager()
