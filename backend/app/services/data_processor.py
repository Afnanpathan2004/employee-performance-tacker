"""
Data processing service for handling uploaded performance files.
"""
import io
import csv
import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime, date
import pandas as pd
import structlog

from sqlalchemy.orm import Session
from app.models.employee import Employee
from app.models.performance import PerformanceRecord, PerformanceScore, ComputationConfig
from app.models.file import UploadedFile
from app.models.user import UserRole
from app.services.scoring_engine import ScoringEngine
from app.services.s3_service import S3Service
from app.services.audit_service import AuditService

logger = structlog.get_logger()


class DataProcessor:
    """Service for processing uploaded performance data files."""
    
    def __init__(self, db: Session, correlation_id: str, user_id: str):
        self.db = db
        self.correlation_id = correlation_id
        self.user_id = user_id
        self.s3_service = S3Service()
        self.audit_service = AuditService(db)
    
    async def process_uploaded_file(self, file_id: str) -> Dict[str, Any]:
        """
        Process an uploaded file and compute performance scores.
        
        Args:
            file_id: ID of the uploaded file to process
            
        Returns:
            Processing result with statistics
        """
        try:
            # Get uploaded file record
            uploaded_file = self.db.query(UploadedFile).filter(
                UploadedFile.id == file_id
            ).first()
            
            if not uploaded_file:
                raise ValueError(f"File {file_id} not found")
            
            if uploaded_file.processing_status != "uploaded":
                raise ValueError(f"File {file_id} is not in uploadable state: {uploaded_file.processing_status}")
            
            # Update status to processing
            uploaded_file.processing_status = "processing"
            self.db.commit()
            
            # Log processing start
            await self.audit_service.log_file_processing_start(
                user_id=self.user_id,
                user_role=UserRole.SYSTEM,
                file_id=file_id,
                filename=uploaded_file.filename,
                correlation_id=self.correlation_id
            )
            
            logger.info(
                "Starting file processing",
                file_id=file_id,
                filename=uploaded_file.filename,
                correlation_id=self.correlation_id
            )
            
            # Download and parse file
            file_content = await self.s3_service.download_file(uploaded_file.s3_key)
            performance_data = await self._parse_file_content(file_content, uploaded_file.original_filename)
            
            # Process each record
            results = await self._process_performance_records(
                performance_data, 
                uploaded_file
            )
            
            # Update file status
            uploaded_file.processing_status = "completed" if results["errors"] == 0 else "completed_with_errors"
            uploaded_file.processed_at = datetime.utcnow()
            uploaded_file.records_processed = results["processed"]
            uploaded_file.records_failed = results["errors"]
            
            if results["error_details"]:
                uploaded_file.processing_error = "\n".join(results["error_details"])
            
            self.db.commit()
            
            # Log processing completion
            await self.audit_service.log_file_processing_complete(
                user_id=self.user_id,
                user_role=UserRole.SYSTEM,
                file_id=file_id,
                filename=uploaded_file.filename,
                records_processed=results["processed"],
                records_failed=results["errors"],
                correlation_id=self.correlation_id
            )
            
            logger.info(
                "File processing completed",
                file_id=file_id,
                processed=results["processed"],
                errors=results["errors"],
                correlation_id=self.correlation_id
            )
            
            return {
                "file_id": file_id,
                "status": uploaded_file.processing_status,
                "records_processed": results["processed"],
                "records_failed": results["errors"],
                "employees_created": results["employees_created"],
                "scores_computed": results["scores_computed"],
                "processing_time": results["processing_time"],
                "error_details": results["error_details"]
            }
            
        except Exception as e:
            # Update file status to failed
            if 'uploaded_file' in locals():
                uploaded_file.processing_status = "failed"
                uploaded_file.processing_error = str(e)
                uploaded_file.processed_at = datetime.utcnow()
                self.db.commit()
            
            # Log error
            await self.audit_service.log_action(
                user_id=self.user_id,
                user_role=UserRole.SYSTEM,
                action="file_processing_failed",
                target_table="uploaded_files",
                target_id=file_id,
                changes={"error": str(e)},
                correlation_id=self.correlation_id
            )
            
            logger.error(
                "File processing failed",
                file_id=file_id,
                error=str(e),
                correlation_id=self.correlation_id,
                exc_info=True
            )
            
            raise
    
    async def _parse_file_content(self, content: bytes, filename: str) -> List[Dict[str, Any]]:
        """Parse file content into list of performance records."""
        try:
            # Determine file type and parse
            if filename.lower().endswith('.csv'):
                df = pd.read_csv(io.BytesIO(content))
            elif filename.lower().endswith(('.xlsx', '.xls')):
                df = pd.read_excel(io.BytesIO(content))
            else:
                raise ValueError(f"Unsupported file type: {filename}")
            
            # Convert DataFrame to list of dictionaries
            records = df.to_dict('records')
            
            logger.info(
                "File parsed successfully",
                filename=filename,
                record_count=len(records),
                correlation_id=self.correlation_id
            )
            
            return records
            
        except Exception as e:
            logger.error(
                "Failed to parse file",
                filename=filename,
                error=str(e),
                correlation_id=self.correlation_id
            )
            raise ValueError(f"Failed to parse file: {str(e)}")
    
    async def _process_performance_records(
        self, 
        records: List[Dict[str, Any]], 
        uploaded_file: UploadedFile
    ) -> Dict[str, Any]:
        """Process performance records and compute scores."""
        start_time = datetime.utcnow()
        
        processed_count = 0
        error_count = 0
        employees_created = 0
        scores_computed = 0
        error_details = []
        
        # Get active computation config
        config = self.db.query(ComputationConfig).filter(
            ComputationConfig.active == True
        ).first()
        
        # Initialize scoring engine
        scoring_config = None
        if config:
            scoring_config = {
                "weights": config.weights,
                "thresholds": config.thresholds
            }
        
        scoring_engine = ScoringEngine(scoring_config)
        
        for i, record_data in enumerate(records):
            try:
                # Process individual record
                result = await self._process_single_record(
                    record_data, 
                    uploaded_file, 
                    scoring_engine, 
                    config,
                    i + 1
                )
                
                if result["employee_created"]:
                    employees_created += 1
                if result["score_computed"]:
                    scores_computed += 1
                
                processed_count += 1
                
            except Exception as e:
                error_count += 1
                error_msg = f"Row {i + 1}: {str(e)}"
                error_details.append(error_msg)
                
                logger.warning(
                    "Failed to process record",
                    row=i + 1,
                    employee_id=record_data.get("EmployeeID", "unknown"),
                    error=str(e),
                    correlation_id=self.correlation_id
                )
        
        processing_time = (datetime.utcnow() - start_time).total_seconds()
        
        return {
            "processed": processed_count,
            "errors": error_count,
            "employees_created": employees_created,
            "scores_computed": scores_computed,
            "processing_time": processing_time,
            "error_details": error_details
        }
    
    async def _process_single_record(
        self,
        record_data: Dict[str, Any],
        uploaded_file: UploadedFile,
        scoring_engine: ScoringEngine,
        config: Optional[ComputationConfig],
        row_number: int
    ) -> Dict[str, Any]:
        """Process a single performance record."""
        employee_created = False
        score_computed = False
        
        # Extract and validate required fields
        employee_id = str(record_data.get("EmployeeID", "")).strip()
        if not employee_id:
            raise ValueError("EmployeeID is required")
        
        # Parse period
        period_str = str(record_data.get("Period", "")).strip()
        try:
            period_date = datetime.strptime(f"{period_str}-01", "%Y-%m-%d").date()
        except ValueError:
            raise ValueError(f"Invalid period format: {period_str}")
        
        # Get or create employee
        employee = self.db.query(Employee).filter(
            Employee.employee_id == employee_id
        ).first()
        
        if not employee:
            # Create new employee
            try:
                hire_date_str = str(record_data.get("HireDate", "")).strip()
                hire_date = datetime.strptime(hire_date_str, "%Y-%m-%d").date()
            except ValueError:
                raise ValueError(f"Invalid hire date format: {hire_date_str}")
            
            employee = Employee(
                employee_id=employee_id,
                name=str(record_data.get("Name", "")).strip(),
                role=str(record_data.get("Role", "")).strip(),
                department=str(record_data.get("Department", "")).strip(),
                hire_date=hire_date,
                current_salary=float(record_data.get("Salary", 0)),
                cost_center=str(record_data.get("CostCenter", "")).strip()
            )
            
            self.db.add(employee)
            self.db.flush()  # Get the ID
            employee_created = True
            
            # Log employee creation
            await self.audit_service.log_employee_creation(
                user_id=self.user_id,
                user_role=UserRole.SYSTEM,
                employee_id=employee.employee_id,
                employee_name=employee.name,
                department=employee.department,
                role=employee.role,
                correlation_id=self.correlation_id
            )
        
        # Check for duplicate performance record
        existing_record = self.db.query(PerformanceRecord).filter(
            PerformanceRecord.employee_id == employee_id,
            PerformanceRecord.period == period_date
        ).first()
        
        if existing_record:
            raise ValueError(f"Performance record already exists for {employee_id} in {period_str}")
        
        # Create performance record
        performance_record = PerformanceRecord(
            employee_id=employee_id,
            period=period_date,
            work_days_expected=int(record_data.get("WorkDaysExpected", 0)),
            attendance_days_present=int(record_data.get("AttendanceDaysPresent", 0)),
            late_count=int(record_data.get("LateCount", 0)),
            absence_unexcused=int(record_data.get("AbsenceUnexcused", 0)),
            leaves_approved=int(record_data.get("LeavesApproved", 0)),
            project_deliverables_completed=int(record_data.get("ProjectDeliverablesCompleted", 0)),
            expected_deliverables=int(record_data.get("ExpectedDeliverables", 0)),
            quality_issues=int(record_data.get("QualityIssues", 0)),
            manager_remarks=str(record_data.get("ManagerRemarks", "")).strip() or None,
            disciplinary_remarks=str(record_data.get("DisciplinaryRemarks", "")).strip() or None,
            overtime_hours=float(record_data.get("OvertimeHours", 0)),
            customer_complaints=int(record_data.get("CustomerComplaints", 0)),
            revenue_generated=float(record_data.get("RevenueGenerated", 0)),
            source_file_id=uploaded_file.id
        )
        
        self.db.add(performance_record)
        self.db.flush()  # Get the ID
        
        # Compute performance scores
        performance_data = {
            "role": employee.role,
            "salary": float(employee.current_salary),
            "work_days_expected": performance_record.work_days_expected,
            "attendance_days_present": performance_record.attendance_days_present,
            "late_count": performance_record.late_count,
            "absence_unexcused": performance_record.absence_unexcused,
            "leaves_approved": performance_record.leaves_approved,
            "project_deliverables_completed": performance_record.project_deliverables_completed,
            "expected_deliverables": performance_record.expected_deliverables,
            "quality_issues": performance_record.quality_issues,
            "manager_remarks": performance_record.manager_remarks or "",
            "disciplinary_remarks": performance_record.disciplinary_remarks or "",
            "overtime_hours": float(performance_record.overtime_hours),
            "customer_complaints": performance_record.customer_complaints,
            "revenue_generated": float(performance_record.revenue_generated)
        }
        
        scores = scoring_engine.compute_performance_score(performance_data)
        
        # Create performance score record
        performance_score = PerformanceScore(
            performance_record_id=performance_record.id,
            computation_config_id=config.id if config else None,
            attendance_score=scores["attendance_score"],
            punctuality_score=scores["punctuality_score"],
            output_score=scores["output_score"],
            quality_score=scores["quality_score"],
            behavior_score=scores["behavior_score"],
            cost_score=scores["cost_score"],
            performance_index=scores["performance_index"],
            explanation=scores["explanation"]
        )
        
        self.db.add(performance_score)
        score_computed = True
        
        # Log performance record creation
        await self.audit_service.log_performance_score_computation(
            user_id=self.user_id,
            user_role=UserRole.SYSTEM,
            performance_record_id=str(performance_record.id),
            employee_id=employee_id,
            performance_index=scores["performance_index"],
            correlation_id=self.correlation_id
        )
        
        return {
            "employee_created": employee_created,
            "score_computed": score_computed
        }
    
