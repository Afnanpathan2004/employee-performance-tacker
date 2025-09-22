"""
Employee endpoints for retrieving employee data and performance information.
"""
from typing import List, Optional, Dict, Any
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc
import structlog

from app.core.database import get_db
from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore
from app.schemas.employee import EmployeeResponse, EmployeePerformanceResponse
from app.api.dependencies.auth import get_current_user, require_department_access

router = APIRouter()
logger = structlog.get_logger()


@router.get("/", response_model=List[EmployeeResponse])
async def get_employees(
    department: Optional[str] = Query(None, description="Filter by department"),
    role: Optional[str] = Query(None, description="Filter by role"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of records to return"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_department_access)
):
    """
    Get list of employees with optional filtering.
    
    Managers can only see employees in their department.
    HR and Admin can see all employees.
    """
    query = db.query(Employee)
    
    # Apply department filtering based on user role
    user_role = current_user.get("role")
    user_department = current_user.get("department")
    
    if hasattr(user_role, 'value'):
        role_value = user_role.value
    else:
        role_value = str(user_role)
    
    if role_value == "manager" and user_department:
        query = query.filter(Employee.department == user_department)
    elif department:
        # HR/Admin can filter by any department
        if role_value in ["admin", "hr"]:
            query = query.filter(Employee.department == department)
        elif role_value == "manager" and department != user_department:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Managers can only access their own department"
            )
    
    # Apply role filter
    if role:
        query = query.filter(Employee.role == role)
    
    # Apply pagination
    employees = query.offset(skip).limit(limit).all()
    
    return [EmployeeResponse.from_orm(emp) for emp in employees]


@router.get("/{employee_id}", response_model=EmployeeResponse)
async def get_employee(
    employee_id: str,
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_department_access)
):
    """Get specific employee by ID."""
    employee = db.query(Employee).filter(Employee.employee_id == employee_id).first()
    
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found"
        )
    
    # Check department access for managers
    user_role = current_user.get("role")
    user_department = current_user.get("department")
    
    if hasattr(user_role, 'value'):
        role_value = user_role.value
    else:
        role_value = str(user_role)
    
    if role_value == "manager" and user_department and employee.department != user_department:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Employee not in your department"
        )
    
    return EmployeeResponse.from_orm(employee)


@router.get("/{employee_id}/performance", response_model=EmployeePerformanceResponse)
async def get_employee_performance(
    employee_id: str,
    from_date: Optional[date] = Query(None, description="Start date (YYYY-MM-DD)"),
    to_date: Optional[date] = Query(None, description="End date (YYYY-MM-DD)"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_department_access)
):
    """
    Get employee performance data with timeline.
    
    Returns performance records and computed scores for the specified date range.
    """
    # Check if employee exists and user has access
    employee = db.query(Employee).filter(Employee.employee_id == employee_id).first()
    
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found"
        )
    
    # Check department access for managers
    user_role = current_user.get("role")
    user_department = current_user.get("department")
    
    if hasattr(user_role, 'value'):
        role_value = user_role.value
    else:
        role_value = str(user_role)
    
    if role_value == "manager" and user_department and employee.department != user_department:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Employee not in your department"
        )
    
    # Build query for performance records
    query = db.query(PerformanceRecord).filter(
        PerformanceRecord.employee_id == employee_id
    )
    
    if from_date:
        query = query.filter(PerformanceRecord.period >= from_date)
    if to_date:
        query = query.filter(PerformanceRecord.period <= to_date)
    
    # Get performance records ordered by period
    performance_records = query.order_by(desc(PerformanceRecord.period)).all()
    
    # Get associated performance scores
    performance_data = []
    for record in performance_records:
        # Get the latest score for this record
        score = db.query(PerformanceScore).filter(
            PerformanceScore.performance_record_id == record.id
        ).order_by(desc(PerformanceScore.computed_at)).first()
        
        performance_data.append({
            "period": record.period,
            "raw_data": {
                "work_days_expected": record.work_days_expected,
                "attendance_days_present": record.attendance_days_present,
                "late_count": record.late_count,
                "absence_unexcused": record.absence_unexcused,
                "leaves_approved": record.leaves_approved,
                "project_deliverables_completed": record.project_deliverables_completed,
                "expected_deliverables": record.expected_deliverables,
                "quality_issues": record.quality_issues,
                "manager_remarks": record.manager_remarks,
                "disciplinary_remarks": record.disciplinary_remarks,
                "overtime_hours": float(record.overtime_hours) if record.overtime_hours else 0,
                "customer_complaints": record.customer_complaints,
                "revenue_generated": float(record.revenue_generated) if record.revenue_generated else 0,
            },
            "computed_scores": {
                "attendance_score": float(score.attendance_score) if score else None,
                "punctuality_score": float(score.punctuality_score) if score else None,
                "output_score": float(score.output_score) if score else None,
                "quality_score": float(score.quality_score) if score else None,
                "behavior_score": float(score.behavior_score) if score else None,
                "cost_score": float(score.cost_score) if score else None,
                "performance_index": float(score.performance_index) if score else None,
                "explanation": score.explanation if score else None,
                "computed_at": score.computed_at if score else None,
            } if score else None
        })
    
    return EmployeePerformanceResponse(
        employee=EmployeeResponse.from_orm(employee),
        performance_data=performance_data,
        total_records=len(performance_data)
    )
