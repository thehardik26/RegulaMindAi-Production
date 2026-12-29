@echo off
setlocal EnableExtensions

set "ROOT=%~dp0"
if not exist "%ROOT%docker\docker-compose.yml" (
    if exist "C:\Users\hardi\OneDrive\Desktop\RegulaMindAi-Production\docker\docker-compose.yml" (
        set "ROOT=C:\Users\hardi\OneDrive\Desktop\RegulaMindAi-Production\"
    )
)

set "COMPOSE_FILE=%ROOT%docker\docker-compose.yml"

echo ==================================================
echo   Stopping RegulaMind AI
echo   Project: %ROOT%
echo ==================================================
echo.

:: 1. Close Backend and Frontend launcher windows (and child processes)
echo [1/3] Closing Backend and Frontend windows...
taskkill /FI "WINDOWTITLE eq RegulaMind-Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq RegulaMind-Frontend*" /T /F >nul 2>&1

:: 2. Ensure nothing is still listening on ports 8000 (backend) or 5173 (frontend)
echo [2/3] Stopping any remaining processes on ports 8000 and 5173...
for %%P in (8000 5173) do (
    for /f "tokens=5" %%A in ('netstat -ano ^| findstr /R /C:":%%P .*LISTENING"') do (
        if not "%%A"=="0" (
            taskkill /PID %%A /T /F >nul 2>&1
        )
    )
)

:: 3. Stop Docker Compose containers (preserves data volumes)
echo [3/3] Stopping PostgreSQL and Qdrant containers...
docker info >nul 2>&1
if errorlevel 1 (
    echo [INFO] Docker engine is not running; skipped container shutdown.
) else (
    docker compose -f "%COMPOSE_FILE%" down
)

echo.
echo ==================================================
echo   RegulaMind AI has been stopped.
echo   Database and Qdrant data volumes are preserved.
echo ==================================================
echo.
pause
