"""
Admin endpoints for system configuration and management.
"""
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import structlog

from app.core.database import get_db
from app.models.performance import ComputationConfig
from app.schemas.admin import ComputationConfigResponse, CreateComputationConfigRequest
from app.api.dependencies.auth import require_admin

router = APIRouter()
logger = structlog.get_logger()


@router.get("/computation-configs", response_model=List[ComputationConfigResponse])
async def get_computation_configs(
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin)
):
    """Get all computation configurations."""
    configs = db.query(ComputationConfig).order_by(ComputationConfig.created_at.desc()).all()
    return [ComputationConfigResponse.from_orm(config) for config in configs]


@router.post("/computation-configs", response_model=ComputationConfigResponse)
async def create_computation_config(
    config_data: CreateComputationConfigRequest,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin)
):
    """Create new computation configuration."""
    # Validate weights sum to 1.0
    total_weight = sum(config_data.weights.values())
    if abs(total_weight - 1.0) > 0.001:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Weights must sum to 1.0, got {total_weight}"
        )
    
    # Deactivate other configs if this is set as active
    if config_data.active:
        db.query(ComputationConfig).update({"active": False})
    
    config = ComputationConfig(
        name=config_data.name,
        description=config_data.description,
        weights=config_data.weights,
        thresholds=config_data.thresholds,
        created_by=current_user["username"],
        active=config_data.active
    )
    
    db.add(config)
    db.commit()
    db.refresh(config)
    
    logger.info(
        "Computation config created",
        config_id=str(config.id),
        name=config.name,
        created_by=current_user["username"]
    )
    
    return ComputationConfigResponse.from_orm(config)


@router.put("/computation-configs/{config_id}/activate")
async def activate_computation_config(
    config_id: str,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin)
):
    """Activate a computation configuration (deactivates others)."""
    config = db.query(ComputationConfig).filter(ComputationConfig.id == config_id).first()
    
    if not config:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Configuration not found"
        )
    
    # Deactivate all other configs
    db.query(ComputationConfig).update({"active": False})
    
    # Activate this config
    config.active = True
    db.commit()
    
    logger.info(
        "Computation config activated",
        config_id=config_id,
        name=config.name,
        activated_by=current_user["username"]
    )
    
    return {"message": f"Configuration '{config.name}' activated successfully"}


@router.get("/system-stats")
async def get_system_stats(
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_admin)
):
    """Get system statistics for admin dashboard."""
    from app.models.file import UploadedFile
    from app.models.employee import Employee
    from app.models.performance import PerformanceRecord
    from app.models.audit import AuditLog
    from sqlalchemy import func
    
    stats = {}
    
    # File statistics
    file_stats = db.query(
        UploadedFile.processing_status,
        func.count(UploadedFile.id).label('count')
    ).group_by(UploadedFile.processing_status).all()
    
    stats['files'] = {stat.processing_status: stat.count for stat in file_stats}
    
    # Employee statistics
    emp_stats = db.query(
        Employee.department,
        func.count(Employee.id).label('count')
    ).group_by(Employee.department).all()
    
    stats['employees_by_department'] = {stat.department: stat.count for stat in emp_stats}
    
    # Performance record statistics
    perf_count = db.query(func.count(PerformanceRecord.id)).scalar()
    stats['total_performance_records'] = perf_count
    
    # Recent audit activity
    recent_audits = db.query(func.count(AuditLog.id)).filter(
        AuditLog.timestamp >= func.now() - func.interval('24 hours')
    ).scalar()
    stats['recent_audit_entries'] = recent_audits
    
    return stats
