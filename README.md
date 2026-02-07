# LocalAI Desktop

Cross-platform Tauri + React desktop app with a FastAPI backend for local Stable Diffusion image generation and model discovery (Civitai + Hugging Face).

## Repository layout
- `apps/desktop` – Tauri + React + TypeScript UI (Vite).
- `apps/backend` – FastAPI server handling generation, downloads, and model registry.
- `shared/types` – Shared TypeScript definitions for frontend/backends alignment.

## Prerequisites
- **Node.js** >= 18
- **Rust** toolchain + `cargo` (for Tauri)
- **Python** >= 3.10 (venv recommended)
- Platform deps for Tauri: see https://tauri.app/start/prerequisites/
- GPU optional. CUDA-capable GPU recommended; CPU works but is slow.

## Setup
1) Install JS tooling (root helper scripts + frontend):
```bash
npm install          # installs root dev tools (concurrently)
cd apps/desktop && npm install
```

2) Install backend deps:
```bash
cd ../backend
python -m venv .venv
source .venv/bin/activate  # or .venv\\Scripts\\activate on Windows
pip install -U pip
pip install -e .
```

## Running in development
Terminal 1 – start backend:
```bash
cd apps/backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 11434
```

Terminal 2 – start desktop UI:
```bash
cd apps/desktop
npm run dev:tauri
```

This launches Vite + Tauri with the UI talking to the local backend on `http://127.0.0.1:11434`.

## Building
```bash
cd apps/desktop
npm run build:tauri
```
This bundles the frontend and packages the Tauri app. Ensure the backend binary/process is available in production; by default, the app expects the backend reachable at `http://127.0.0.1:11434`. You can ship the backend as a companion process or service.

## Notes & assumptions
- Models and outputs stored under `~/Pictures/LocalAIApp` (override via env `LOCALAI_HOME`).
- Backend base URL is read from `VITE_BACKEND_URL` (defaults to `http://127.0.0.1:11434`).
- Model downloads are handled by the backend queue; providers send download URLs to `/downloads/enqueue`.
- Generation uses `diffusers` SDXL pipeline; ensure you have the model weights downloaded and enough VRAM. CPU mode clamps resolution to keep memory manageable.
- Hugging Face and Civitai requests use their public APIs; add a Civitai API token in Settings if you hit rate limits.

## Troubleshooting
- If `torch` with CUDA is missing, install the correct build from https://pytorch.org/get-started/locally/.
- If `diffusers` is missing or outdated, reinstall backend deps: `pip install -e .`.
- Width/height must be multiples of 8; the backend auto-adjusts and returns the used size.
- For permission issues on downloads, check that `~/Pictures/LocalAIApp` is writable.
