@echo off
REM Start Boss Dashboard backend (FastAPI + uvicorn)
echo Starting Boss Dashboard backend on http://localhost:8000
echo API docs: http://localhost:8000/api/docs
echo.

cd /d %~dp0
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
