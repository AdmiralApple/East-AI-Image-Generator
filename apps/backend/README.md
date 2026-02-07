# LocalAI Backend

FastAPI backend serving generation and download endpoints for the LocalAI desktop app.

## Run
```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .[generation]
uvicorn app.main:app --reload --port 11434
```

## Environment
- `LOCALAI_HOME` – base directory for models and outputs (default `~/Pictures/LocalAIApp`).
- `LOCALAI_MODELS_DIRNAME`, `LOCALAI_OUTPUTS_DIRNAME` – override subfolder names.

## Endpoints
- `GET /health` – runtime info.
- `GET /models/local` – discovered downloaded models.
- `POST /downloads/enqueue` / `GET /downloads` / `POST /downloads/cancel`
- `POST /generate` – Stable Diffusion XL text-to-image.
