"""
Report generation endpoints for PDF and CSV exports.
"""
from typing import Optional, Dict, Any
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
import structlog

from app.core.database import get_db
from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore
from app.services.pdf_service import PDFService
from app.api.dependencies.auth import get_current_user, require_hr

router = APIRouter()
logger = structlog.get_logger()


@router.get("/employee/{employee_id}")
async def generate_employee_report(
    employee_id: str,
    period: Optional[str] = Query(None, description="Period in YYYY-MM format"),
    format: str = Query("pdf", regex="^(pdf|csv)$", description="Report format"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Generate performance report for a specific employee.
    
    Returns PDF or CSV report with performance data and analysis.
    """
    # Check if employee exists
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
    
    # Get performance data
    query = db.query(PerformanceRecord).filter(
        PerformanceRecord.employee_id == employee_id
    )
    
    if period:
        try:
            from datetime import datetime
            period_date = datetime.strptime(f"{period}-01", "%Y-%m-%d").date()
            query = query.filter(PerformanceRecord.period == period_date)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid period format. Use YYYY-MM"
            )
    
    performance_records = query.order_by(PerformanceRecord.period.desc()).all()
    
    if not performance_records:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No performance data found for the specified criteria"
        )
    
    # Generate report based on format
    if format == "pdf":
        pdf_service = PDFService()
        pdf_content = await pdf_service.generate_employee_report(
            employee, performance_records, db
        )
        
        filename = f"employee_report_{employee_id}_{period or 'all'}.pdf"
        
        return StreamingResponse(
            io.BytesIO(pdf_content),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    
    else:  # CSV format
        import csv
        from io import StringIO
        
        # Create CSV content
        output = StringIO()
        writer = csv.writer(output)
        
        # Write headers
        writer.writerow([
            'Employee ID', 'Name', 'Department', 'Period', 'Attendance Score',
            'Punctuality Score', 'Output Score', 'Quality Score', 'Behavior Score',
            'Performance Index', 'Work Days Expected', 'Attendance Days Present',
            'Late Count', 'Unexcused Absences', 'Approved Leaves', 'Overtime Hours',
            'Deliverables Completed', 'Expected Deliverables', 'Quality Issues',
            'Customer Complaints', 'Revenue Generated', 'Manager Remarks'
        ])
        
        # Write data rows
        for record in performance_records:
            score = db.query(PerformanceScore).filter(
                PerformanceScore.performance_record_id == record.id
            ).order_by(PerformanceScore.computed_at.desc()).first()
            
            writer.writerow([
                employee.employee_id, employee.name, employee.department,
                record.period.strftime('%Y-%m'),
                score.attendance_score if score else 'N/A',
                score.punctuality_score if score else 'N/A',
                score.output_score if score else 'N/A',
                score.quality_score if score else 'N/A',
                score.behavior_score if score else 'N/A',
                score.performance_index if score else 'N/A',
                record.work_days_expected, record.attendance_days_present,
                record.late_count, record.absence_unexcused,
                record.leaves_approved, record.overtime_hours,
                record.project_deliverables_completed, record.expected_deliverables,
                record.quality_issues, record.customer_complaints,
                record.revenue_generated, record.manager_remarks or ''
            ])
        
        csv_content = output.getvalue().encode('utf-8')
        filename = f"employee_report_{employee_id}_{period or 'all'}.csv"
        
        return StreamingResponse(
            io.BytesIO(csv_content),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Type": "text/csv"
            }
        )


@router.get("/department/{department}")
async def generate_department_report(
    department: str,
    period: Optional[str] = Query(None, description="Period in YYYY-MM format"),
    format: str = Query("pdf", regex="^(pdf|csv)$", description="Report format"),
    db: Session = Depends(get_db),
    current_user: Dict[str, Any] = Depends(require_hr)
):
    """
    Generate performance report for an entire department.
    
    HR and Admin only. Returns aggregated department performance data.
    """
    # Get department employees
    employees = db.query(Employee).filter(Employee.department == department).all()
    
    if not employees:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found or has no employees"
        )
    
    # Get performance data for all employees in department
    employee_ids = [emp.employee_id for emp in employees]
    
    query = db.query(PerformanceRecord).filter(
        PerformanceRecord.employee_id.in_(employee_ids)
    )
    
    if period:
        try:
            from datetime import datetime
            period_date = datetime.strptime(f"{period}-01", "%Y-%m-%d").date()
            query = query.filter(PerformanceRecord.period == period_date)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid period format. Use YYYY-MM"
            )
    
    performance_records = query.order_by(PerformanceRecord.period.desc()).all()
    
    if not performance_records:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No performance data found for the specified criteria"
        )
    
    # Generate report based on format
    if format == "pdf":
        pdf_service = PDFService()
        pdf_content = await pdf_service.generate_department_report(
            department, employees, performance_records, db
        )
        
        filename = f"department_report_{department}_{period or 'all'}.pdf"
        
        return StreamingResponse(
            io.BytesIO(pdf_content),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Type": "application/pdf",
                "Cache-Control": "no-cache"
            }
        )
    
    else:  # CSV format
        import csv
        from io import StringIO
        
        # Create CSV content
        output = StringIO()
        writer = csv.writer(output)
        
        # Write headers
        writer.writerow([
            'Employee ID', 'Name', 'Role', 'Period', 'Attendance Score',
            'Punctuality Score', 'Output Score', 'Quality Score', 'Behavior Score',
            'Performance Index', 'Work Days Expected', 'Attendance Days Present',
            'Late Count', 'Unexcused Absences', 'Approved Leaves', 'Overtime Hours',
            'Deliverables Completed', 'Expected Deliverables', 'Quality Issues',
            'Customer Complaints', 'Revenue Generated'
        ])
        
        # Write data rows
        for record in performance_records:
            employee = db.query(Employee).filter(
                Employee.employee_id == record.employee_id
            ).first()
            
            score = db.query(PerformanceScore).filter(
                PerformanceScore.performance_record_id == record.id
            ).order_by(PerformanceScore.computed_at.desc()).first()
            
            writer.writerow([
                employee.employee_id, employee.name, employee.role,
                record.period.strftime('%Y-%m'),
                score.attendance_score if score else 'N/A',
                score.punctuality_score if score else 'N/A',
                score.output_score if score else 'N/A',
                score.quality_score if score else 'N/A',
                score.behavior_score if score else 'N/A',
                score.performance_index if score else 'N/A',
                record.work_days_expected, record.attendance_days_present,
                record.late_count, record.absence_unexcused,
                record.leaves_approved, record.overtime_hours,
                record.project_deliverables_completed, record.expected_deliverables,
                record.quality_issues, record.customer_complaints,
                record.revenue_generated
            ])
        
        csv_content = output.getvalue().encode('utf-8')
        filename = f"department_report_{department}_{period or 'all'}.csv"
        
        return StreamingResponse(
            io.BytesIO(csv_content),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Type": "text/csv"
            }
        )
