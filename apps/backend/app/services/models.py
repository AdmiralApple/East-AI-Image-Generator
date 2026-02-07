from __future__ import annotations

import json
from pathlib import Path
from typing import List

from app.config import settings
from app.models.schemas import LocalModel, LocalModelFile, SourceEnum


SUPPORTED_EXTENSIONS = {".safetensors", ".ckpt", ".bin"}


def _files_in_dir(folder: Path) -> list[LocalModelFile]:
    files: list[LocalModelFile] = []
    for file in folder.iterdir():
        if file.is_file() and file.suffix.lower() in SUPPORTED_EXTENSIONS:
            files.append(LocalModelFile(name=file.name, path=str(file), size=file.stat().st_size))
    return files


def list_local_models() -> List[LocalModel]:
    models: List[LocalModel] = []
    base = settings.models_path
    if not base.exists():
        return models

    for manifest_path in base.rglob("manifest.json"):
        try:
            manifest_data = json.loads(manifest_path.read_text())
            items = manifest_data if isinstance(manifest_data, list) else [manifest_data]
        except Exception:
            items = []

        for item in items:
            parent = manifest_path.parent
            files = _files_in_dir(parent)
            models.append(
                LocalModel(
                    id=str(item.get("id") or parent.name),
                    source=SourceEnum(item.get("source", SourceEnum.manual)),
                    name=item.get("name") or parent.name,
                    version=item.get("version"),
                    files=files,
                    tags=[],
                    metadata_path=str(manifest_path),
                )
            )

    if not models:
        for folder in base.rglob("*"):
            if folder.is_dir():
                files = _files_in_dir(folder)
                if files:
                    models.append(
                        LocalModel(
                            id=folder.name,
                            source=SourceEnum.manual,
                            name=folder.name,
                            version=None,
                            files=files,
                            tags=[],
                            metadata_path=None,
                        )
                    )
    return models
