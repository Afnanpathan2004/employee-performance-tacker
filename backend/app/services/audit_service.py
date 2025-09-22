"""
Audit logging service for tracking all system actions.
"""
import uuid
from typing import Dict, Any, Optional
from datetime import datetime
from sqlalchemy.orm import Session
import structlog

from app.models.audit import AuditLog
from app.models.user import User, UserRole

logger = structlog.get_logger()


class AuditService:
    """Service for creating and managing audit logs."""
    
    def __init__(self, db: Session):
        self.db = db
    
    async def log_action(
        self,
        user_id: str,
        user_role: UserRole,
        action: str,
        target_table: str,
        target_id: str,
        changes: Dict[str, Any],
        correlation_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> str:
        """
        Create an audit log entry.
        
        Args:
            user_id: ID of the user performing the action
            user_role: Role of the user
            action: Action being performed (e.g., 'create', 'update', 'delete')
            target_table: Database table being affected
            target_id: ID of the record being affected
            changes: Dictionary of changes made
            correlation_id: Optional correlation ID for request tracking
            ip_address: Optional IP address of the user
            user_agent: Optional user agent string
            
        Returns:
            ID of the created audit log entry
        """
        if not correlation_id:
            correlation_id = str(uuid.uuid4())
        
        audit_log = AuditLog(
            user_id=user_id,
            user_role=user_role.value,
            action=action,
            target_table=target_table,
            target_id=target_id,
            changes=changes,
            correlation_id=correlation_id,
            ip_address=ip_address,
            user_agent=user_agent
        )
        
        self.db.add(audit_log)
        self.db.flush()  # Get the ID without committing
        
        logger.info(
            "Audit log created",
            audit_id=audit_log.id,
            user_id=user_id,
            action=action,
            target_table=target_table,
            target_id=target_id,
            correlation_id=correlation_id
        )
        
        return audit_log.id
    
    async def log_file_upload(
        self,
        user_id: str,
        user_role: UserRole,
        file_id: str,
        filename: str,
        file_size: int,
        correlation_id: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> str:
        """Log file upload action."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="file_uploaded",
            target_table="uploaded_files",
            target_id=file_id,
            changes={
                "filename": filename,
                "file_size": file_size,
                "action": "upload"
            },
            correlation_id=correlation_id,
            ip_address=ip_address,
            user_agent=user_agent
        )
    
    async def log_file_processing_start(
        self,
        user_id: str,
        user_role: UserRole,
        file_id: str,
        filename: str,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log file processing start."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="file_processing_started",
            target_table="uploaded_files",
            target_id=file_id,
            changes={
                "filename": filename,
                "status": "processing"
            },
            correlation_id=correlation_id
        )
    
    async def log_file_processing_complete(
        self,
        user_id: str,
        user_role: UserRole,
        file_id: str,
        filename: str,
        records_processed: int,
        records_failed: int,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log file processing completion."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="file_processing_completed",
            target_table="uploaded_files",
            target_id=file_id,
            changes={
                "filename": filename,
                "records_processed": records_processed,
                "records_failed": records_failed,
                "status": "completed" if records_failed == 0 else "completed_with_errors"
            },
            correlation_id=correlation_id
        )
    
    async def log_employee_creation(
        self,
        user_id: str,
        user_role: UserRole,
        employee_id: str,
        employee_name: str,
        department: str,
        role: str,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log employee creation."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="employee_created",
            target_table="employees",
            target_id=employee_id,
            changes={
                "name": employee_name,
                "department": department,
                "role": role,
                "action": "create"
            },
            correlation_id=correlation_id
        )
    
    async def log_performance_score_computation(
        self,
        user_id: str,
        user_role: UserRole,
        performance_record_id: str,
        employee_id: str,
        performance_index: float,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log performance score computation."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="performance_score_computed",
            target_table="performance_scores",
            target_id=performance_record_id,
            changes={
                "employee_id": employee_id,
                "performance_index": performance_index,
                "action": "compute"
            },
            correlation_id=correlation_id
        )
    
    async def log_hr_action(
        self,
        user_id: str,
        user_role: UserRole,
        action_id: str,
        employee_id: str,
        action_type: str,
        status: str,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log HR action creation or update."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action=f"hr_action_{status.lower()}",
            target_table="hr_actions",
            target_id=action_id,
            changes={
                "employee_id": employee_id,
                "action_type": action_type,
                "status": status
            },
            correlation_id=correlation_id
        )
    
    async def log_report_generation(
        self,
        user_id: str,
        user_role: UserRole,
        report_type: str,
        target_id: str,
        format_type: str,
        correlation_id: Optional[str] = None
    ) -> str:
        """Log report generation."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="report_generated",
            target_table="reports",
            target_id=target_id,
            changes={
                "report_type": report_type,
                "format": format_type,
                "action": "generate"
            },
            correlation_id=correlation_id
        )
    
    async def log_configuration_change(
        self,
        user_id: str,
        user_role: UserRole,
        config_id: str,
        config_type: str,
        changes: Dict[str, Any],
        correlation_id: Optional[str] = None
    ) -> str:
        """Log configuration changes."""
        return await self.log_action(
            user_id=user_id,
            user_role=user_role,
            action="configuration_updated",
            target_table="computation_configs",
            target_id=config_id,
            changes={
                "config_type": config_type,
                "changes": changes
            },
            correlation_id=correlation_id
        )
    
    def get_audit_trail(
        self,
        target_table: Optional[str] = None,
        target_id: Optional[str] = None,
        user_id: Optional[str] = None,
        action: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0
    ) -> list:
        """
        Retrieve audit trail with filters.
        
        Args:
            target_table: Filter by target table
            target_id: Filter by target ID
            user_id: Filter by user ID
            action: Filter by action type
            start_date: Filter by start date
            end_date: Filter by end date
            limit: Maximum number of records to return
            offset: Number of records to skip
            
        Returns:
            List of audit log records
        """
        query = self.db.query(AuditLog)
        
        if target_table:
            query = query.filter(AuditLog.target_table == target_table)
        
        if target_id:
            query = query.filter(AuditLog.target_id == target_id)
        
        if user_id:
            query = query.filter(AuditLog.user_id == user_id)
        
        if action:
            query = query.filter(AuditLog.action == action)
        
        if start_date:
            query = query.filter(AuditLog.timestamp >= start_date)
        
        if end_date:
            query = query.filter(AuditLog.timestamp <= end_date)
        
        return query.order_by(AuditLog.timestamp.desc()).offset(offset).limit(limit).all()
    
    def get_user_activity(
        self,
        user_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 50
    ) -> list:
        """Get activity trail for a specific user."""
        return self.get_audit_trail(
            user_id=user_id,
            start_date=start_date,
            end_date=end_date,
            limit=limit
        )
    
    def get_entity_history(
        self,
        target_table: str,
        target_id: str,
        limit: int = 50
    ) -> list:
        """Get complete history for a specific entity."""
        return self.get_audit_trail(
            target_table=target_table,
            target_id=target_id,
            limit=limit
        )
