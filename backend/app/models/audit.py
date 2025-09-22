"""
Audit logging model for tracking all system changes.
"""
from datetime import datetime
from typing import Optional, Dict, Any

from sqlalchemy import Column, String, DateTime, Text, JSON, Index
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.core.database import Base


class AuditLog(Base):
    """Immutable audit log for all system actions."""
    
    __tablename__ = "audit_logs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    
    # User and action information
    user_id = Column(String(100), nullable=False, index=True)
    user_role = Column(String(20), nullable=False)
    action = Column(String(100), nullable=False, index=True)
    
    # Target information
    target_table = Column(String(50), nullable=False)
    target_id = Column(String(100), nullable=False, index=True)
    
    # Change details
    changes = Column(JSON)  # Before/after state or action details
    
    # Request context
    correlation_id = Column(UUID(as_uuid=True), nullable=False, index=True)
    ip_address = Column(String(45))  # IPv4 or IPv6
    user_agent = Column(Text)
    
    # Timestamp (immutable)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # Indexes for performance
    __table_args__ = (
        Index('ix_audit_user_action', 'user_id', 'action'),
        Index('ix_audit_target', 'target_table', 'target_id'),
        Index('ix_audit_timestamp_desc', 'timestamp'),
    )
    
    def __repr__(self):
        return f"<AuditLog(user={self.user_id}, action={self.action}, target={self.target_table}:{self.target_id})>"
