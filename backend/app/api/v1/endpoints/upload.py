"""
File upload endpoints for performance data.
"""
import hashlib
import uuid
from datetime import datetime
from typing import List, Dict, Any
import json

from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
import pandas as pd
import structlog

from app.core.database import get_db
from app.core.config import settings
from app.models.file import UploadedFile
from app.schemas.upload import UploadResponse, ValidationReport
from app.services.file_validator import FileValidator
from app.services.s3_service import S3Service
from app.api.dependencies.auth import get_current_user

router = APIRouter()
logger = structlog.get_logger()

# Required CSV columns
REQUIRED_COLUMNS = [
    "EmployeeID", "Name", "Role", "Department", "Period", "HireDate", 
    "Salary", "WorkDaysExpected", "AttendanceDaysPresent", "LateCount",
    "AbsenceUnexcused", "LeavesApproved", "ProjectDeliverablesCompleted",
    "ExpectedDeliverables", "QualityIssues", "ManagerRemarks", 
    "DisciplinaryRemarks", "OvertimeHours", "CustomerComplaints",
    "RevenueGenerated", "CostCenter"
]


@router.post("/local", response_model=UploadResponse)
async def upload_local_file(
    file: UploadFile = File(...),
    period: str = Form(..., description="Period in YYYY-MM format"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload performance data file to local storage (folder/OneDrive).
    
    - **file**: CSV or Excel file with employee performance data
    - **period**: Period in YYYY-MM format (e.g., "2025-07")
    
    Returns file ID and validation report.
    """
    correlation_id = str(uuid.uuid4())
    
    logger.info(
        "Local file upload started",
        filename=file.filename,
        period=period,
        user=current_user.get("username"),
        correlation_id=correlation_id
    )
    
    try:
        # Validate file size
        if file.size > settings.max_file_size_mb * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum limit of {settings.max_file_size_mb}MB"
            )
        
        # Validate file extension
        file_extension = f".{file.filename.split('.')[-1].lower()}"
        if file_extension not in settings.allowed_file_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type not allowed. Supported types: {', '.join(settings.allowed_file_extensions)}"
            )
        
        # Validate period format
        try:
            datetime.strptime(period, "%Y-%m")
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Period must be in YYYY-MM format (e.g., '2025-07')"
            )
        
        # Read file content
        content = await file.read()
        
        # Calculate checksum
        checksum = hashlib.sha256(content).hexdigest()
        
        # Check for duplicate files
        existing_file = db.query(UploadedFile).filter(
            UploadedFile.checksum == checksum,
            UploadedFile.upload_period == period
        ).first()
        
        if existing_file:
            logger.warning(
                "Duplicate file upload attempt",
                checksum=checksum,
                period=period,
                existing_file_id=str(existing_file.id),
                correlation_id=correlation_id
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"File with identical content already uploaded for period {period}"
            )
        
        # Create local storage directory
        import os
        from pathlib import Path
        
        storage_dir = Path("uploads") / period
        storage_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate unique filename
        file_id = uuid.uuid4()
        local_filename = f"{file_id}_{file.filename}"
        local_path = storage_dir / local_filename
        
        # Save file locally
        with open(local_path, "wb") as f:
            f.write(content)
        
        # Validate file content (simplified for local storage)
        validation_report = {
            "errors": [],
            "warnings": [],
            "has_critical_errors": False,
            "records_count": 0
        }
        
        # Try to read and validate CSV/Excel
        try:
            if file_extension == '.csv':
                df = pd.read_csv(local_path)
            else:
                df = pd.read_excel(local_path)
            
            validation_report["records_count"] = len(df)
            
            # Check for required columns (simplified)
            missing_cols = [col for col in ["EmployeeID", "Name", "Department"] if col not in df.columns]
            if missing_cols:
                validation_report["warnings"].append(f"Missing recommended columns: {', '.join(missing_cols)}")
                
        except Exception as e:
            validation_report["errors"].append(f"File reading error: {str(e)}")
            validation_report["has_critical_errors"] = True
        
        # Create database record
        uploaded_file = UploadedFile(
            id=file_id,
            filename=local_filename,
            original_filename=file.filename,
            file_size=len(content),
            content_type=file.content_type,
            checksum=checksum,
            s3_bucket=None,  # Local storage
            s3_key=None,
            s3_path=str(local_path),
            uploader=current_user["username"],
            upload_period=period,
            processing_status="uploaded",
            validation_errors=json.dumps(validation_report["errors"]) if validation_report["errors"] else None,
            validation_warnings=json.dumps(validation_report["warnings"]) if validation_report["warnings"] else None,
        )
        
        db.add(uploaded_file)
        db.commit()
        db.refresh(uploaded_file)
        
        logger.info(
            "Local file uploaded successfully",
            file_id=str(file_id),
            filename=file.filename,
            local_path=str(local_path),
            correlation_id=correlation_id
        )
        
        return {
            "file_id": str(file_id),
            "filename": file.filename,
            "status": "uploaded",
            "validation_report": validation_report,
            "correlation_id": correlation_id,
            "local_path": str(local_path),
            "message": "File uploaded successfully to local storage."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "Local file upload failed",
            filename=file.filename,
            error=str(e),
            correlation_id=correlation_id,
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="File upload failed. Please try again."
        )


@router.post("/", response_model=UploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    period: str = Form(..., description="Period in YYYY-MM format"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload performance data file (CSV/Excel).
    
    - **file**: CSV or Excel file with employee performance data
    - **period**: Period in YYYY-MM format (e.g., "2025-07")
    
    Returns file ID and validation report.
    """
    correlation_id = str(uuid.uuid4())
    
    logger.info(
        "File upload started",
        filename=file.filename,
        period=period,
        user=current_user.get("username"),
        correlation_id=correlation_id
    )
    
    try:
        # Validate file size
        if file.size > settings.max_file_size_mb * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum limit of {settings.max_file_size_mb}MB"
            )
        
        # Validate file extension
        file_extension = f".{file.filename.split('.')[-1].lower()}"
        if file_extension not in settings.allowed_file_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File type not allowed. Supported types: {', '.join(settings.allowed_file_extensions)}"
            )
        
        # Validate period format
        try:
            datetime.strptime(period, "%Y-%m")
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Period must be in YYYY-MM format (e.g., '2025-07')"
            )
        
        # Read file content
        content = await file.read()
        
        # Calculate checksum
        checksum = hashlib.sha256(content).hexdigest()
        
        # Check for duplicate files
        existing_file = db.query(UploadedFile).filter(
            UploadedFile.checksum == checksum,
            UploadedFile.upload_period == period
        ).first()
        
        if existing_file:
            logger.warning(
                "Duplicate file upload attempt",
                checksum=checksum,
                period=period,
                existing_file_id=str(existing_file.id),
                correlation_id=correlation_id
            )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"File with identical content already uploaded for period {period}"
            )
        
        # Validate file content
        validator = FileValidator()
        validation_report = await validator.validate_file(content, file_extension)
        
        if validation_report.has_critical_errors:
            logger.error(
                "File validation failed",
                filename=file.filename,
                errors=validation_report.errors,
                correlation_id=correlation_id
            )
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={
                    "error": "File validation failed",
                    "validation_report": validation_report.dict(),
                    "correlation_id": correlation_id
                }
            )
        
        # Generate unique filename
        file_id = uuid.uuid4()
        s3_filename = f"{period}/{file_id}_{file.filename}"
        
        # Upload to S3/MinIO
        s3_service = S3Service()
        s3_path = await s3_service.upload_file(
            content, 
            s3_filename, 
            file.content_type
        )
        
        # Create database record
        uploaded_file = UploadedFile(
            id=file_id,
            filename=s3_filename,
            original_filename=file.filename,
            file_size=len(content),
            content_type=file.content_type,
            checksum=checksum,
            s3_bucket=settings.s3_bucket_name,
            s3_key=s3_filename,
            s3_path=s3_path,
            uploader=current_user["username"],
            upload_period=period,
            processing_status="uploaded",
            validation_errors=json.dumps(validation_report.errors) if validation_report.errors else None,
            validation_warnings=json.dumps(validation_report.warnings) if validation_report.warnings else None,
        )
        
        db.add(uploaded_file)
        db.commit()
        db.refresh(uploaded_file)
        
        logger.info(
            "File uploaded successfully",
            file_id=str(file_id),
            filename=file.filename,
            s3_path=s3_path,
            validation_warnings_count=len(validation_report.warnings),
            correlation_id=correlation_id
        )
        
        return UploadResponse(
            file_id=str(file_id),
            filename=file.filename,
            status="uploaded",
            validation_report=validation_report,
            correlation_id=correlation_id,
            message="File uploaded successfully. Use the process endpoint to start processing."
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "File upload failed",
            filename=file.filename,
            error=str(e),
            correlation_id=correlation_id,
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="File upload failed. Please try again."
        )


@router.post("/{file_id}/process")
async def process_file(
    file_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Start processing an uploaded file.
    
    - **file_id**: ID of the uploaded file to process
    
    Returns processing status and job information.
    """
    correlation_id = str(uuid.uuid4())
    
    logger.info(
        "File processing requested",
        file_id=file_id,
        user=current_user.get("username"),
        correlation_id=correlation_id
    )
    
    try:
        # Get file record
        uploaded_file = db.query(UploadedFile).filter(
            UploadedFile.id == file_id
        ).first()
        
        if not uploaded_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        if uploaded_file.processing_status not in ["uploaded", "failed"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File is already {uploaded_file.processing_status}"
            )
        
        # Update status to processing
        uploaded_file.processing_status = "processing"
        db.commit()
        
        # TODO: Start background processing task
        # For now, return immediate response
        
        logger.info(
            "File processing started",
            file_id=file_id,
            correlation_id=correlation_id
        )
        
        return {
            "file_id": file_id,
            "status": "processing",
            "correlation_id": correlation_id,
            "message": "File processing started. Check status endpoint for progress."
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "File processing failed to start",
            file_id=file_id,
            error=str(e),
            correlation_id=correlation_id,
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to start file processing. Please try again."
        )


@router.get("/{file_id}/status")
async def get_file_status(
    file_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get processing status of an uploaded file.
    
    - **file_id**: ID of the uploaded file
    
    Returns current processing status and details.
    """
    try:
        uploaded_file = db.query(UploadedFile).filter(
            UploadedFile.id == file_id
        ).first()
        
        if not uploaded_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        return {
            "file_id": file_id,
            "filename": uploaded_file.original_filename,
            "status": uploaded_file.processing_status,
            "uploaded_at": uploaded_file.uploaded_at,
            "processed_at": uploaded_file.processed_at,
            "records_processed": uploaded_file.records_processed,
            "records_failed": uploaded_file.records_failed,
            "processing_error": uploaded_file.processing_error,
            "validation_errors": json.loads(uploaded_file.validation_errors) if uploaded_file.validation_errors else None,
            "validation_warnings": json.loads(uploaded_file.validation_warnings) if uploaded_file.validation_warnings else None,
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "Failed to get file status",
            file_id=file_id,
            error=str(e),
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve file status"
        )
