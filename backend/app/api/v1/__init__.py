"""
API v1 router configuration.
"""
from fastapi import APIRouter

from app.api.v1.endpoints import auth, upload, employees, dashboard, reports, admin, processing, audit

# Create API router
api_router = APIRouter()

# Include authentication router from new location
from app.api.auth import router as auth_router
api_router.include_router(auth_router, tags=["authentication"])

# Include all endpoint routers
api_router.include_router(upload.router, prefix="/upload", tags=["file-upload"])
api_router.include_router(processing.router, prefix="/processing", tags=["processing"])
api_router.include_router(employees.router, prefix="/employees", tags=["employees"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
api_router.include_router(admin.router, prefix="/admin", tags=["administration"])
api_router.include_router(audit.router, prefix="/audit", tags=["audit"])
