"""
Pydantic schemas for audit endpoints.
"""
from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field


class AuditLogResponse(BaseModel):
    """Response schema for audit log entries."""
    id: str
    user_id: str
    user_role: str
    action: str
    target_table: str
    target_id: str
    changes: Dict[str, Any]
    timestamp: datetime
    correlation_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

    class Config:
        from_attributes = True


class AuditTrailQuery(BaseModel):
    """Query parameters for audit trail filtering."""
    target_table: Optional[str] = None
    target_id: Optional[str] = None
    user_id: Optional[str] = None
    action: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    limit: int = Field(100, ge=1, le=1000)
    offset: int = Field(0, ge=0)


class AuditStatsResponse(BaseModel):
    """Response schema for audit statistics."""
    total_audit_logs: int
    action_counts: Dict[str, int]
    top_users: list
    table_counts: Dict[str, int]
    date_range: Dict[str, Optional[datetime]]
