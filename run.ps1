# BloodLink - PowerShell Runner
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "          Starting BloodLink Project              " -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start Backend in a new window
Write-Host "`n[1/2] Launching FastAPI Backend (http://localhost:8000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$rootDir\backend'; if (Test-Path '.\.venv\Scripts\Activate.ps1') { . .\.venv\Scripts\Activate.ps1 }; uvicorn app.main:app --reload --port 8000"

# 2. Start Frontend in a new window
Write-Host "[2/2] Launching React Vite Frontend (http://localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$rootDir\frontend'; npm run dev"

Write-Host "`n===================================================" -ForegroundColor Green
Write-Host "Both services are launching in separate windows:" -ForegroundColor Green
Write-Host "  - Backend API:   http://localhost:8000" -ForegroundColor White
Write-Host "  - Swagger Docs:  http://localhost:8000/docs" -ForegroundColor White
Write-Host "  - Web App UI:    http://localhost:5173" -ForegroundColor White
Write-Host "===================================================" -ForegroundColor Green

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"
