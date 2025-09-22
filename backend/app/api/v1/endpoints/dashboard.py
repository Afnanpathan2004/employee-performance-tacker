"""
Dashboard endpoints for performance analytics and summaries.
"""
from typing import List, Optional, Dict, Any
from datetime import date, datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc
import structlog

from app.core.database import get_db
from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore
from app.schemas.dashboard import DashboardSummaryResponse, DepartmentSummary, PerformanceTrend
from app.api.dependencies.auth import get_current_user, require_department_access

router = APIRouter()
logger = structlog.get_logger()


@router.get("/summary", response_model=DashboardSummaryResponse)
async def get_dashboard_summary(
    period: Optional[str] = Query(None, description="Period in YYYY-MM format"),
    department: Optional[str] = Query(None, description="Filter by department"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_department_access)
):
    """
    Get dashboard summary with performance metrics.
    
    Returns aggregated performance data by department and overall statistics.
    """
    # Apply department filtering based on user role
    user_role = current_user.get("role")
    user_department = current_user.get("department")
    
    if hasattr(user_role, 'value'):
        role_value = user_role.value
    else:
        role_value = str(user_role)
    
    # Build base query
    query = db.query(
        Employee.department,
        func.count(Employee.id).label('total_employees'),
        func.avg(PerformanceScore.performance_index).label('avg_performance'),
        func.count(
            func.case([(PerformanceScore.performance_index < 60, 1)])
        ).label('flagged_employees'),
        func.count(
            func.case([(PerformanceScore.performance_index < 40, 1)])
        ).label('critical_employees')
    ).join(
        PerformanceRecord, Employee.employee_id == PerformanceRecord.employee_id
    ).join(
        PerformanceScore, PerformanceRecord.id == PerformanceScore.performance_record_id
    )
    
    # Apply filters
    if role_value == "manager" and user_department:
        query = query.filter(Employee.department == user_department)
    elif department and role_value in ["admin", "hr"]:
        query = query.filter(Employee.department == department)
    
    if period:
        try:
            period_date = datetime.strptime(f"{period}-01", "%Y-%m-%d").date()
            query = query.filter(PerformanceRecord.period == period_date)
        except ValueError:
            pass  # Invalid period format, ignore filter
    
    # Group by department
    department_stats = query.group_by(Employee.department).all()
    
    # Calculate overall statistics
    total_employees = sum(stat.total_employees for stat in department_stats)
    total_flagged = sum(stat.flagged_employees for stat in department_stats)
    total_critical = sum(stat.critical_employees for stat in department_stats)
    
    # Calculate weighted average performance
    if total_employees > 0:
        weighted_avg = sum(
            (stat.avg_performance or 0) * stat.total_employees 
            for stat in department_stats
        ) / total_employees
    else:
        weighted_avg = 0
    
    # Build department summaries
    department_summaries = []
    for stat in department_stats:
        department_summaries.append(DepartmentSummary(
            department=stat.department,
            total_employees=stat.total_employees,
            average_performance=round(stat.avg_performance or 0, 2),
            flagged_employees=stat.flagged_employees,
            critical_employees=stat.critical_employees,
            flagged_percentage=round((stat.flagged_employees / stat.total_employees) * 100, 1) if stat.total_employees > 0 else 0
        ))
    
    # Get performance trends (last 6 months)
    trends_query = db.query(
        PerformanceRecord.period,
        func.avg(PerformanceScore.performance_index).label('avg_performance'),
        func.count(PerformanceScore.id).label('total_records')
    ).join(
        PerformanceScore, PerformanceRecord.id == PerformanceScore.performance_record_id
    ).join(
        Employee, PerformanceRecord.employee_id == Employee.employee_id
    )
    
    # Apply same department filtering for trends
    if role_value == "manager" and user_department:
        trends_query = trends_query.filter(Employee.department == user_department)
    elif department and role_value in ["admin", "hr"]:
        trends_query = trends_query.filter(Employee.department == department)
    
    trends_data = trends_query.group_by(PerformanceRecord.period).order_by(desc(PerformanceRecord.period)).limit(6).all()
    
    performance_trends = [
        PerformanceTrend(
            period=trend.period,
            average_performance=round(trend.avg_performance or 0, 2),
            total_records=trend.total_records
        )
        for trend in reversed(trends_data)  # Reverse to get chronological order
    ]
    
    return DashboardSummaryResponse(
        total_employees=total_employees,
        average_performance=round(weighted_avg, 2),
        flagged_employees=total_flagged,
        critical_employees=total_critical,
        department_summaries=department_summaries,
        performance_trends=performance_trends,
        period=period,
        generated_at=datetime.utcnow()
    )


@router.get("/flagged-employees")
async def get_flagged_employees(
    threshold: int = Query(60, ge=0, le=100, description="Performance threshold for flagging"),
    department: Optional[str] = Query(None, description="Filter by department"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=500, description="Number of records to return"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_department_access)
):
    """
    Get list of employees flagged for performance issues.
    
    Returns employees with performance index below the specified threshold.
    """
    user_role = current_user.get("role")
    user_department = current_user.get("department")
    
    if hasattr(user_role, 'value'):
        role_value = user_role.value
    else:
        role_value = str(user_role)
    
    # Build query for flagged employees
    query = db.query(
        Employee,
        PerformanceScore.performance_index,
        PerformanceScore.computed_at,
        PerformanceRecord.period
    ).join(
        PerformanceRecord, Employee.employee_id == PerformanceRecord.employee_id
    ).join(
        PerformanceScore, PerformanceRecord.id == PerformanceScore.performance_record_id
    ).filter(
        PerformanceScore.performance_index < threshold
    )
    
    # Apply department filtering
    if role_value == "manager" and user_department:
        query = query.filter(Employee.department == user_department)
    elif department and role_value in ["admin", "hr"]:
        query = query.filter(Employee.department == department)
    
    # Get latest scores per employee
    subquery = db.query(
        PerformanceRecord.employee_id,
        func.max(PerformanceScore.computed_at).label('latest_computed_at')
    ).join(
        PerformanceScore, PerformanceRecord.id == PerformanceScore.performance_record_id
    ).group_by(PerformanceRecord.employee_id).subquery()
    
    query = query.join(
        subquery,
        and_(
            PerformanceRecord.employee_id == subquery.c.employee_id,
            PerformanceScore.computed_at == subquery.c.latest_computed_at
        )
    )
    
    # Apply pagination and ordering
    flagged_employees = query.order_by(
        PerformanceScore.performance_index.asc()
    ).offset(skip).limit(limit).all()
    
    # Format response
    results = []
    for emp, performance_index, computed_at, period in flagged_employees:
        results.append({
            "employee_id": emp.employee_id,
            "name": emp.name,
            "role": emp.role,
            "department": emp.department,
            "performance_index": float(performance_index),
            "period": period,
            "computed_at": computed_at,
            "severity": "critical" if performance_index < 40 else "warning"
        })
    
    return {
        "flagged_employees": results,
        "total_count": len(results),
        "threshold": threshold,
        "department_filter": department
    }
