# BloodLink — Blood Bank Inventory & Donor Coordination System

A full-stack university DBMS & software engineering project built with a **separated backend (FastAPI + SQLite)** and **frontend (React + Vite)**.

## Project Structure
```text
BloodLink/
├── PRD.md                  # Product Requirements Document
├── README.md               # Setup & architecture guide
├── backend/                # FastAPI + SQLite REST API
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── schema.sql
│   │   ├── seed.sql
│   │   ├── models.py
│   │   ├── routers/
│   │   └── services/
│   ├── tests/
│   └── requirements.txt
└── frontend/               # React + Vite SPA
    ├── package.json
    ├── vite.config.js
    └── src/
```

## Quick Start

### Option A: One-Click Startup (Recommended)
Simply double-click **`run.bat`** (or execute in PowerShell):
```powershell
.\run.ps1
```
This automatically:
1. Activates the Python virtual environment and launches the **FastAPI backend** on `http://localhost:8000`.
2. Launches the **React + Vite frontend** on `http://localhost:5173`.
3. Opens the application in your default browser.

To stop both services at once, double-click **`stop.bat`**.

---

### Option B: Manual Startup

#### 1. Run the Backend (`http://localhost:8000`)
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```
- Interactive Swagger API Docs: `http://localhost:8000/docs`
- Run automated tests:
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

#### 2. Run the Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```
Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.
