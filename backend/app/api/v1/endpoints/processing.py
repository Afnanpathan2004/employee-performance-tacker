"""
Processing endpoints for triggering data processing and monitoring status.
"""
import uuid
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
import structlog

from app.core.database import get_db
from app.api.dependencies.auth import get_current_user, require_roles
from app.models.user import User, UserRole
from app.models.file import UploadedFile
from app.services.data_processor import DataProcessor
from app.schemas.processing import ProcessingRequest, ProcessingResponse, ProcessingStatus

logger = structlog.get_logger()
router = APIRouter()


@router.post("/process/{file_id}", response_model=ProcessingResponse)
async def trigger_file_processing(
    file_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.HR, UserRole.MANAGER]))
):
    """
    Trigger processing of an uploaded file.
    
    This endpoint starts background processing of performance data,
    including score computation and data persistence.
    """
    correlation_id = str(uuid.uuid4())
    
    logger.info(
        "Processing request received",
        file_id=file_id,
        user_id=current_user.id,
        correlation_id=correlation_id
    )
    
    # Verify file exists and is in correct state
    uploaded_file = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
    if not uploaded_file:
        raise HTTPException(status_code=404, detail="File not found")
    
    if uploaded_file.processing_status not in ["uploaded", "failed"]:
        raise HTTPException(
            status_code=400,
            detail=f"File cannot be processed in current state: {uploaded_file.processing_status}"
        )
    
    # Create processor and start background task
    processor = DataProcessor(db, correlation_id, current_user.id)
    
    # Add background task
    background_tasks.add_task(
        _process_file_background,
        processor,
        file_id,
        correlation_id
    )
    
    # Update file status to queued
    uploaded_file.processing_status = "queued"
    db.commit()
    
    return ProcessingResponse(
        file_id=file_id,
        status="queued",
        message="File processing has been queued",
        correlation_id=correlation_id
    )


@router.get("/status/{file_id}", response_model=ProcessingStatus)
async def get_processing_status(
    file_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get the processing status of a file."""
    uploaded_file = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
    if not uploaded_file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Check access permissions
    if current_user.role not in [UserRole.ADMIN, UserRole.HR]:
        # Non-admin users can only see files they uploaded
        if uploaded_file.uploaded_by != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")
    
    return ProcessingStatus(
        file_id=file_id,
        filename=uploaded_file.filename,
        status=uploaded_file.processing_status,
        uploaded_at=uploaded_file.uploaded_at,
        processed_at=uploaded_file.processed_at,
        records_processed=uploaded_file.records_processed,
        records_failed=uploaded_file.records_failed,
        processing_error=uploaded_file.processing_error,
        upload_period=uploaded_file.upload_period
    )


@router.post("/reprocess/{file_id}", response_model=ProcessingResponse)
async def reprocess_file(
    file_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.HR]))
):
    """
    Reprocess a file that failed or needs recomputation.
    
    This will delete existing performance records and scores
    for this file and reprocess from scratch.
    """
    correlation_id = str(uuid.uuid4())
    
    logger.info(
        "Reprocessing request received",
        file_id=file_id,
        user_id=current_user.id,
        correlation_id=correlation_id
    )
    
    uploaded_file = db.query(UploadedFile).filter(UploadedFile.id == file_id).first()
    if not uploaded_file:
        raise HTTPException(status_code=404, detail="File not found")
    
    if uploaded_file.processing_status == "processing":
        raise HTTPException(
            status_code=400,
            detail="File is currently being processed"
        )
    
    # Create processor and start background task
    processor = DataProcessor(db, correlation_id, current_user.id)
    
    # Add background task for reprocessing
    background_tasks.add_task(
        _reprocess_file_background,
        processor,
        file_id,
        correlation_id
    )
    
    # Update file status
    uploaded_file.processing_status = "queued"
    uploaded_file.processing_error = None
    uploaded_file.records_processed = None
    uploaded_file.records_failed = None
    uploaded_file.processed_at = None
    db.commit()
    
    return ProcessingResponse(
        file_id=file_id,
        status="queued",
        message="File reprocessing has been queued",
        correlation_id=correlation_id
    )


@router.get("/queue/status")
async def get_queue_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.ADMIN, UserRole.HR]))
):
    """Get the current processing queue status."""
    from sqlalchemy import func
    
    # Get counts by status
    status_counts = db.query(
        UploadedFile.processing_status,
        func.count(UploadedFile.id).label('count')
    ).group_by(UploadedFile.processing_status).all()
    
    status_summary = {status: count for status, count in status_counts}
    
    # Get queued files
    queued_files = db.query(UploadedFile).filter(
        UploadedFile.processing_status == "queued"
    ).order_by(UploadedFile.uploaded_at).limit(10).all()
    
    # Get processing files
    processing_files = db.query(UploadedFile).filter(
        UploadedFile.processing_status == "processing"
    ).order_by(UploadedFile.uploaded_at).all()
    
    return {
        "status_summary": status_summary,
        "queued_files": [
            {
                "file_id": f.id,
                "filename": f.filename,
                "uploaded_at": f.uploaded_at,
                "upload_period": f.upload_period
            }
            for f in queued_files
        ],
        "processing_files": [
            {
                "file_id": f.id,
                "filename": f.filename,
                "uploaded_at": f.uploaded_at,
                "upload_period": f.upload_period
            }
            for f in processing_files
        ]
    }


async def _process_file_background(
    processor: DataProcessor,
    file_id: str,
    correlation_id: str
):
    """Background task for file processing."""
    try:
        logger.info(
            "Starting background file processing",
            file_id=file_id,
            correlation_id=correlation_id
        )
        
        result = await processor.process_uploaded_file(file_id)
        
        logger.info(
            "Background file processing completed",
            file_id=file_id,
            result=result,
            correlation_id=correlation_id
        )
        
    except Exception as e:
        logger.error(
            "Background file processing failed",
            file_id=file_id,
            error=str(e),
            correlation_id=correlation_id,
            exc_info=True
        )


async def _reprocess_file_background(
    processor: DataProcessor,
    file_id: str,
    correlation_id: str
):
    """Background task for file reprocessing."""
    try:
        logger.info(
            "Starting background file reprocessing",
            file_id=file_id,
            correlation_id=correlation_id
        )
        
        # First, clean up existing records
        await _cleanup_existing_records(processor.db, file_id)
        
        # Then process the file
        result = await processor.process_uploaded_file(file_id)
        
        logger.info(
            "Background file reprocessing completed",
            file_id=file_id,
            result=result,
            correlation_id=correlation_id
        )
        
    except Exception as e:
        logger.error(
            "Background file reprocessing failed",
            file_id=file_id,
            error=str(e),
            correlation_id=correlation_id,
            exc_info=True
        )


async def _cleanup_existing_records(db: Session, file_id: str):
    """Clean up existing performance records and scores for a file."""
    from app.models.performance import PerformanceRecord, PerformanceScore
    
    # Get performance records for this file
    records = db.query(PerformanceRecord).filter(
        PerformanceRecord.source_file_id == file_id
    ).all()
    
    # Delete associated scores
    for record in records:
        db.query(PerformanceScore).filter(
            PerformanceScore.performance_record_id == record.id
        ).delete()
    
    # Delete performance records
    db.query(PerformanceRecord).filter(
        PerformanceRecord.source_file_id == file_id
    ).delete()
    
    db.commit()
    
    logger.info(
        "Cleaned up existing records",
        file_id=file_id,
        records_deleted=len(records)
    )
