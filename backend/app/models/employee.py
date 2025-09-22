"""
Employee model for storing employee master data.
"""
from datetime import date
from typing import Optional

from sqlalchemy import Column, String, Date, Integer, Numeric, Index
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.core.database import Base


class Employee(Base):
    """Employee master data model."""
    
    __tablename__ = "employees"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    employee_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    role = Column(String(100), nullable=False)
    department = Column(String(100), nullable=False, index=True)
    hire_date = Column(Date, nullable=False)
    current_salary = Column(Numeric(12, 2), nullable=False)
    cost_center = Column(String(50), nullable=False, index=True)
    
    # Relationships
    performance_records = relationship("PerformanceRecord", back_populates="employee")
    hr_actions = relationship("HRAction", back_populates="employee")
    
    # Indexes for performance
    __table_args__ = (
        Index('ix_employee_dept_role', 'department', 'role'),
        Index('ix_employee_cost_center', 'cost_center'),
    )
    
    def __repr__(self):
        return f"<Employee(id={self.employee_id}, name={self.name}, dept={self.department})>"
