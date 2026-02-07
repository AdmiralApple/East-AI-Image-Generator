@echo off
setlocal

rem Launch backend (FastAPI) and frontend (Tauri dev) in separate windows.
set "ROOT=%~dp0"
set "BACKEND=%ROOT%apps\backend"
set "FRONTEND=%ROOT%apps\desktop"

if not exist "%BACKEND%" (
  echo Backend path not found: %BACKEND%
  goto :eof
)
if not exist "%FRONTEND%" (
  echo Frontend path not found: %FRONTEND%
  goto :eof
)

start "LocalAI Backend" cmd /k "cd /d ""%BACKEND%"" && if exist .venv\Scripts\activate.bat (call .venv\Scripts\activate.bat) && uvicorn app.main:app --reload --port 11434"

if not exist "%FRONTEND%\node_modules" (
  echo Installing frontend deps...
  pushd "%FRONTEND%"
  npm install
  popd
)

start "LocalAI Web UI" cmd /k "cd /d ""%FRONTEND%"" && npm run dev:web -- --host --port 5173"
start "" "http://127.0.0.1:5173"

echo Started backend and frontend windows. Close this window if desired.
endlocal
