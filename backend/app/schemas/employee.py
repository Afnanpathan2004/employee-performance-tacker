"""
Pydantic schemas for employee operations.
"""
from typing import List, Optional, Dict, Any
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class EmployeeResponse(BaseModel):
    """Employee information response."""
    id: str = Field(..., description="Internal UUID")
    employee_id: str = Field(..., description="Employee ID")
    name: str = Field(..., description="Employee name")
    role: str = Field(..., description="Job role")
    department: str = Field(..., description="Department")
    hire_date: date = Field(..., description="Hire date")
    current_salary: Decimal = Field(..., description="Current salary")
    cost_center: str = Field(..., description="Cost center")
    
    class Config:
        from_attributes = True


class PerformanceDataPoint(BaseModel):
    """Single performance data point."""
    period: date = Field(..., description="Performance period")
    raw_data: Dict[str, Any] = Field(..., description="Raw performance metrics")
    computed_scores: Optional[Dict[str, Any]] = Field(None, description="Computed performance scores")


class EmployeePerformanceResponse(BaseModel):
    """Employee performance timeline response."""
    employee: EmployeeResponse = Field(..., description="Employee information")
    performance_data: List[PerformanceDataPoint] = Field(..., description="Performance timeline")
    total_records: int = Field(..., description="Total number of performance records")
