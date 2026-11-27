@echo off
title BloodLink - Stopping Services
echo ===================================================
echo           Stopping BloodLink Services
echo ===================================================
echo.

echo Stopping processes listening on port 8000 (Backend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo Stopping processes listening on port 5173 (Frontend)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo All BloodLink services on ports 8000 and 5173 have been stopped.
echo ===================================================
timeout /t 3 >nul
