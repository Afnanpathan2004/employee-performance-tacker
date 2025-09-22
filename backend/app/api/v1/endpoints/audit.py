"""
Audit endpoints for viewing audit trails and system activity.
"""
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.dependencies.auth import get_current_user, require_roles
from app.models.user import User, UserRole
from app.services.audit_service import AuditService
from app.schemas.audit import AuditLogResponse, AuditTrailQuery

router = APIRouter()


@router.get("/trail", response_model=List[AuditLogResponse])
async def get_audit_trail(
    target_table: Optional[str] = Query(None, description="Filter by target table"),
    target_id: Optional[str] = Query(None, description="Filter by target ID"),
    user_id: Optional[str] = Query(None, description="Filter by user ID"),
    action: Optional[str] = Query(None, description="Filter by action type"),
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum records to return"),
    offset: int = Query(0, ge=0, description="Records to skip"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.HR]))
):
    """
    Get audit trail with optional filters.
    
    Only admins and HR can view full audit trails.
    """
    audit_service = AuditService(db)
    
    audit_logs = audit_service.get_audit_trail(
        target_table=target_table,
        target_id=target_id,
        user_id=user_id,
        action=action,
        start_date=start_date,
        end_date=end_date,
        limit=limit,
        offset=offset
    )
    
    return [
        AuditLogResponse(
            id=log.id,
            user_id=log.user_id,
            user_role=log.user_role,
            action=log.action,
            target_table=log.target_table,
            target_id=log.target_id,
            changes=log.changes,
            timestamp=log.timestamp,
            correlation_id=log.correlation_id,
            ip_address=log.ip_address,
            user_agent=log.user_agent
        )
        for log in audit_logs
    ]


@router.get("/user/{user_id}/activity", response_model=List[AuditLogResponse])
async def get_user_activity(
    user_id: str,
    start_date: Optional[datetime] = Query(None, description="Start date filter"),
    end_date: Optional[datetime] = Query(None, description="End date filter"),
    limit: int = Query(50, ge=1, le=500, description="Maximum records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get activity trail for a specific user.
    
    Users can only view their own activity unless they are admin/HR.
    """
    # Check permissions
    if current_user.role not in [UserRole.ADMIN, UserRole.HR]:
        if current_user.id != user_id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    audit_service = AuditService(db)
    
    audit_logs = audit_service.get_user_activity(
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        limit=limit
    )
    
    return [
        AuditLogResponse(
            id=log.id,
            user_id=log.user_id,
            user_role=log.user_role,
            action=log.action,
            target_table=log.target_table,
            target_id=log.target_id,
            changes=log.changes,
            timestamp=log.timestamp,
            correlation_id=log.correlation_id,
            ip_address=log.ip_address,
            user_agent=log.user_agent
        )
        for log in audit_logs
    ]


@router.get("/entity/{target_table}/{target_id}/history", response_model=List[AuditLogResponse])
async def get_entity_history(
    target_table: str,
    target_id: str,
    limit: int = Query(50, ge=1, le=200, description="Maximum records to return"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.HR, UserRole.MANAGER]))
):
    """
    Get complete history for a specific entity.
    
    Shows all changes made to a specific record.
    """
    audit_service = AuditService(db)
    
    audit_logs = audit_service.get_entity_history(
        target_table=target_table,
        target_id=target_id,
        limit=limit
    )
    
    return [
        AuditLogResponse(
            id=log.id,
            user_id=log.user_id,
            user_role=log.user_role,
            action=log.action,
            target_table=log.target_table,
            target_id=log.target_id,
            changes=log.changes,
            timestamp=log.timestamp,
            correlation_id=log.correlation_id,
            ip_address=log.ip_address,
            user_agent=log.user_agent
        )
        for log in audit_logs
    ]


@router.get("/stats")
async def get_audit_stats(
    start_date: Optional[datetime] = Query(None, description="Start date for stats"),
    end_date: Optional[datetime] = Query(None, description="End date for stats"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN]))
):
    """
    Get audit statistics.
    
    Only admins can view system-wide audit statistics.
    """
    from sqlalchemy import func
    from app.models.audit import AuditLog
    
    query = db.query(AuditLog)
    
    if start_date:
        query = query.filter(AuditLog.timestamp >= start_date)
    if end_date:
        query = query.filter(AuditLog.timestamp <= end_date)
    
    # Get action counts
    action_counts = query.with_entities(
        AuditLog.action,
        func.count(AuditLog.id).label('count')
    ).group_by(AuditLog.action).all()
    
    # Get user activity counts
    user_counts = query.with_entities(
        AuditLog.user_id,
        func.count(AuditLog.id).label('count')
    ).group_by(AuditLog.user_id).order_by(
        func.count(AuditLog.id).desc()
    ).limit(10).all()
    
    # Get table activity counts
    table_counts = query.with_entities(
        AuditLog.target_table,
        func.count(AuditLog.id).label('count')
    ).group_by(AuditLog.target_table).all()
    
    # Get total count
    total_count = query.count()
    
    return {
        "total_audit_logs": total_count,
        "action_counts": {action: count for action, count in action_counts},
        "top_users": [{"user_id": user_id, "count": count} for user_id, count in user_counts],
        "table_counts": {table: count for table, count in table_counts},
        "date_range": {
            "start_date": start_date,
            "end_date": end_date
        }
    }
