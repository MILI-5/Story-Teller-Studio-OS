# STORY TELLER — STUDIO OS

A custom studio-management platform for Story Teller Photography.

## Stack
- Frontend: React + TypeScript + Vite + Tailwind CSS v4
- Backend: FastAPI + SQLAlchemy + SQLite (development)
- API client: Axios
- Icons: Lucide React

## Requirements
- Node.js 20.19+ or 22.12+
- Python 3.11+
- VS Code

## Open in VS Code
1. Extract this folder.
2. Open VS Code.
3. Select **File → Open Folder** and choose `story-teller-studio-os`.
4. Open two integrated terminals: one for frontend and one for backend.

## Start the backend (PowerShell)
```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:
- API root: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

## Start the frontend (second PowerShell terminal)
```powershell
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Current milestone
This is the initial workspace scaffold. It includes:
- A branded React shell and dashboard
- Navigation placeholders for the planned modules
- A FastAPI health endpoint
- SQLite database configuration
- The latest Gemini HTML prototype in `reference/`

The prototype is reference material. The React application is the implementation we will extend.
All displayed client/project/financial data is fictional demo data.
