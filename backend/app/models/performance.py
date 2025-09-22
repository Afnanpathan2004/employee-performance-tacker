"""
Performance-related models for storing performance records, scores, and configurations.
"""
from datetime import date, datetime
from typing import Optional, Dict, Any

from sqlalchemy import Column, String, Date, DateTime, Integer, Numeric, Boolean, ForeignKey, JSON, Text
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.core.database import Base


class PerformanceRecord(Base):
    """Raw performance data from uploaded files."""
    
    __tablename__ = "performance_records"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(String(50), ForeignKey("employees.employee_id"), nullable=False, index=True)
    period = Column(Date, nullable=False, index=True)  # First day of the month
    
    # Raw data fields from CSV
    work_days_expected = Column(Integer, nullable=False)
    attendance_days_present = Column(Integer, nullable=False)
    late_count = Column(Integer, nullable=False, default=0)
    absence_unexcused = Column(Integer, nullable=False, default=0)
    leaves_approved = Column(Integer, nullable=False, default=0)
    project_deliverables_completed = Column(Integer, nullable=False, default=0)
    expected_deliverables = Column(Integer, nullable=False)
    quality_issues = Column(Integer, nullable=False, default=0)
    manager_remarks = Column(Text)
    disciplinary_remarks = Column(Text)
    overtime_hours = Column(Numeric(5, 2), nullable=False, default=0)
    customer_complaints = Column(Integer, nullable=False, default=0)
    revenue_generated = Column(Numeric(15, 2), nullable=False, default=0)
    
    # Metadata
    source_file_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_files.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    employee = relationship("Employee", back_populates="performance_records")
    source_file = relationship("UploadedFile", back_populates="performance_records")
    performance_scores = relationship("PerformanceScore", back_populates="performance_record")
    
    def __repr__(self):
        return f"<PerformanceRecord(employee={self.employee_id}, period={self.period})>"


class ComputationConfig(Base):
    """Configuration for performance score computation."""
    
    __tablename__ = "computation_configs"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    
    # Scoring weights (must sum to 1.0)
    weights = Column(JSON, nullable=False)  # {"attendance": 0.25, "punctuality": 0.15, ...}
    
    # Thresholds and parameters
    thresholds = Column(JSON, nullable=False)  # Various threshold configurations
    
    # Metadata
    created_by = Column(String(100), nullable=False)
    active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    performance_scores = relationship("PerformanceScore", back_populates="computation_config")
    
    def __repr__(self):
        return f"<ComputationConfig(name={self.name}, active={self.active})>"


class PerformanceScore(Base):
    """Computed performance scores with explanations."""
    
    __tablename__ = "performance_scores"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    performance_record_id = Column(UUID(as_uuid=True), ForeignKey("performance_records.id"), nullable=False)
    computation_config_id = Column(UUID(as_uuid=True), ForeignKey("computation_configs.id"), nullable=False)
    
    # Individual component scores (0-100)
    attendance_score = Column(Numeric(5, 2), nullable=False)
    punctuality_score = Column(Numeric(5, 2), nullable=False)
    output_score = Column(Numeric(5, 2), nullable=False)
    quality_score = Column(Numeric(5, 2), nullable=False)
    behavior_score = Column(Numeric(5, 2), nullable=False)
    cost_score = Column(Numeric(5, 2), nullable=False)
    
    # Final weighted score (0-100)
    performance_index = Column(Numeric(5, 2), nullable=False, index=True)
    
    # Explanation and audit trail
    explanation = Column(JSON, nullable=False)  # Detailed breakdown of how score was computed
    
    # Metadata
    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    performance_record = relationship("PerformanceRecord", back_populates="performance_scores")
    computation_config = relationship("ComputationConfig", back_populates="performance_scores")
    
    def __repr__(self):
        return f"<PerformanceScore(record_id={self.performance_record_id}, index={self.performance_index})>"
