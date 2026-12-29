@echo off
setlocal EnableExtensions

set "ROOT=%~dp0"
if not exist "%ROOT%backend\venv\Scripts\python.exe" (
    if exist "C:\Users\hardi\OneDrive\Desktop\RegulaMindAi-Production\backend\venv\Scripts\python.exe" (
        set "ROOT=C:\Users\hardi\OneDrive\Desktop\RegulaMindAi-Production\"
    )
)

set "BACKEND_DIR=%ROOT%backend"
set "FRONTEND_DIR=%ROOT%frontend"
set "COMPOSE_FILE=%ROOT%docker\docker-compose.yml"

echo ==================================================
echo   Starting RegulaMind AI
echo   Project: %ROOT%
echo ==================================================
echo.

if not exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    echo [ERROR] Could not find backend\venv\Scripts\python.exe
    echo         Checked: %BACKEND_DIR%
    pause
    exit /b 1
)

if not exist "%FRONTEND_DIR%\package.json" (
    echo [ERROR] Could not find frontend\package.json
    echo         Checked: %FRONTEND_DIR%
    pause
    exit /b 1
)

:: 1. Check Docker Desktop and start if needed
docker info >nul 2>&1
if not errorlevel 1 goto DOCKER_READY

echo [1/4] Docker is not running. Starting Docker Desktop...
if not exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
    echo [WARN] Docker Desktop not found at C:\Program Files\Docker\Docker\Docker Desktop.exe
    goto SKIP_DOCKER
)

start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
echo       Waiting for Docker engine to become ready (up to 60s)...
set /a TRIES=0

:WAIT_DOCKER
set /a TRIES+=1
if %TRIES% GTR 30 (
    echo [WARN] Docker did not start in time. Start Docker Desktop manually and re-run.
    goto SKIP_DOCKER
)
ping -n 3 127.0.0.1 >nul
docker info >nul 2>&1
if errorlevel 1 goto WAIT_DOCKER

:DOCKER_READY
echo [1/4] Starting PostgreSQL and Qdrant containers...
docker compose -f "%COMPOSE_FILE%" up -d
if errorlevel 1 (
    echo [WARN] Failed to start Docker Compose services. Check Docker Desktop.
)

:SKIP_DOCKER

:: 2. Start Backend (FastAPI via venv)
echo [2/4] Starting Backend API on http://127.0.0.1:8000 ...
start "RegulaMind-Backend" /D "%BACKEND_DIR%" cmd /k "title RegulaMind-Backend && venv\Scripts\python.exe -m uvicorn app.main:app --reload"

:: 3. Start Frontend (Vite dev server)
if not exist "%FRONTEND_DIR%\node_modules" (
    echo [WARN] frontend\node_modules not found. Installing dependencies...
    pushd "%FRONTEND_DIR%"
    call npm install
    popd
)
echo [3/4] Starting Frontend UI on http://localhost:5173 ...
start "RegulaMind-Frontend" /D "%FRONTEND_DIR%" cmd /k "title RegulaMind-Frontend && npm run dev"

:: 4. Open browser after short wait
echo [4/4] Waiting for servers to initialize...
ping -n 6 127.0.0.1 >nul
start "" "http://localhost:5173"

echo.
echo ==================================================
echo   RegulaMind AI is starting up!
echo   Frontend : http://localhost:5173
echo   API Docs : http://127.0.0.1:8000/docs
echo   Qdrant   : http://localhost:6333/dashboard
echo.
echo   Keep the Backend and Frontend windows open.
echo   Run stop-project.bat to shut everything down.
echo ==================================================
echo.
pause
