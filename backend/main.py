"""Boss dashboard - FastAPI main app."""

import sys
import os
import io
from pathlib import Path

# Force UTF-8 output on Windows
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Add parent dir to sys.path so 'backend' package imports work
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.config import HOST, PORT
from backend.api.jobs import router as jobs_router
from backend.api.stats import router as stats_router
from backend.api.admin import router as admin_router
from backend.api.chat import router as chat_router

app = FastAPI(
    title="Boss Dashboard API",
    description="合肥 Python 岗位市场分析后端 API",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# CORS - allow Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(jobs_router, prefix="/api/jobs", tags=["jobs"])
app.include_router(stats_router, prefix="/api/stats", tags=["stats"])
app.include_router(admin_router, prefix="/api/admin", tags=["admin"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.0.0"}


if __name__ == "__main__":
    import uvicorn
    print(f"🚀 Boss Dashboard: http://localhost:{PORT}")
    print(f"📚 API Docs: http://localhost:{PORT}/api/docs")
    uvicorn.run("backend.main:app", host=HOST, port=PORT, reload=True)
