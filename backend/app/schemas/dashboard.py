"""
Pydantic schemas for dashboard operations.
"""
from typing import List, Optional
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class DepartmentSummary(BaseModel):
    """Department performance summary."""
    department: str = Field(..., description="Department name")
    total_employees: int = Field(..., description="Total employees in department")
    average_performance: float = Field(..., description="Average performance index")
    flagged_employees: int = Field(..., description="Number of flagged employees")
    critical_employees: int = Field(..., description="Number of critical employees")
    flagged_percentage: float = Field(..., description="Percentage of flagged employees")


class PerformanceTrend(BaseModel):
    """Performance trend data point."""
    period: date = Field(..., description="Performance period")
    average_performance: float = Field(..., description="Average performance for period")
    total_records: int = Field(..., description="Total records for period")


class DashboardSummaryResponse(BaseModel):
    """Dashboard summary response."""
    total_employees: int = Field(..., description="Total number of employees")
    average_performance: float = Field(..., description="Overall average performance")
    flagged_employees: int = Field(..., description="Total flagged employees")
    critical_employees: int = Field(..., description="Total critical employees")
    department_summaries: List[DepartmentSummary] = Field(..., description="Department breakdowns")
    performance_trends: List[PerformanceTrend] = Field(..., description="Performance trends over time")
    period: Optional[str] = Field(None, description="Filtered period")
    generated_at: datetime = Field(..., description="Report generation timestamp")
