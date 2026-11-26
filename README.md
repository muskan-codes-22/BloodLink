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

### 1. Run the Backend (`http://localhost:8000`)
```powershell
cd backend
uvicorn.exe app.main:app --reload --port 8000
```
- Interactive Swagger API Docs: `http://localhost:8000/docs`
- Run automated tests:
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### 2. Run the Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```
Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.
