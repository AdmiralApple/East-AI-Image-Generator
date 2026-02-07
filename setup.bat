@echo off
setlocal

echo.
echo === LocalAI Desktop setup (Windows) ===
echo This will create a Python venv, install backend deps, and install Node deps.
echo.

set "REPO_ROOT=%~dp0"

rem Backend setup
pushd "%REPO_ROOT%apps\backend"
if not exist ".venv\Scripts\activate.bat" (
  echo Creating Python venv...
  python -m venv .venv
)
if exist ".venv\Scripts\activate.bat" (
  call .venv\Scripts\activate.bat
  echo Installing backend dependencies...
  python -m pip install -U pip
  python -m pip install -e .[generation]
) else (
  echo Failed to create/locate .venv. Please ensure Python 3.10+ is installed.
)
popd

rem Root JS tooling (concurrently, etc.)
pushd "%REPO_ROOT%"
if not exist "node_modules" (
  echo Installing root JS deps...
  npm install
) else (
  echo Root JS deps already present (node_modules found).
)
popd

rem Frontend deps
pushd "%REPO_ROOT%apps\desktop"
if not exist "node_modules" (
  echo Installing desktop UI deps...
  npm install
) else (
  echo Desktop UI deps already present (node_modules found).
)
popd

echo.
echo Setup complete.
echo Next steps:
echo   1) Start backend:   cd apps\\backend ^&^& .venv\\Scripts\\activate ^&^& uvicorn app.main:app --reload --port 11434
echo   2) Start desktop:   cd apps\\desktop ^&^& npm run dev:tauri
echo.

endlocal
