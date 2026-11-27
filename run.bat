@echo off
title BloodLink - Launching Services
echo ===================================================
echo           Starting BloodLink Project
echo ===================================================
echo.

:: Get the directory of this script
set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

echo [1/2] Starting FastAPI Backend on http://localhost:8000 ...
start "BloodLink - Backend (FastAPI)" cmd /k "cd /d "%ROOT_DIR%backend" && if exist .venv\Scripts\activate.bat ( call .venv\Scripts\activate.bat ) && uvicorn app.main:app --reload --port 8000"

echo [2/2] Starting React Vite Frontend on http://localhost:5173 ...
start "BloodLink - Frontend (React + Vite)" cmd /k "cd /d "%ROOT_DIR%frontend" && npm run dev"

echo.
echo ===================================================
echo Both services are starting in separate windows:
echo   - Backend API:    http://localhost:8000
echo   - Swagger Docs:   http://localhost:8000/docs
echo   - Web App UI:     http://localhost:5173
echo ===================================================
echo.
echo Waiting a moment, then opening BloodLink in your default browser...
timeout /t 3 >nul
start http://localhost:5173

pause
