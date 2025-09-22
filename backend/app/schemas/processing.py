"""
Pydantic schemas for processing endpoints.
"""
from datetime import datetime
from typing import Optional, List, Dict
from pydantic import BaseModel, Field


class ProcessingRequest(BaseModel):
    """Request to process a file."""
    file_id: str = Field(..., description="ID of the file to process")
    force_reprocess: bool = Field(
        default=False,
        description="Force reprocessing even if already processed"
    )


class ProcessingResponse(BaseModel):
    """Response from processing request."""
    file_id: str = Field(..., description="ID of the file being processed")
    status: str = Field(..., description="Processing status: queued, processing, completed, failed")
    message: str = Field(..., description="Additional info about the processing result")
    correlation_id: str = Field(..., description="Correlation ID for tracking")


class ProcessingStatus(BaseModel):
    """Detailed processing status for a file."""
    file_id: str = Field(..., description="ID of the processed file")
    filename: str = Field(..., description="Name of the uploaded file")
    status: str = Field(..., description="Current processing status")
    uploaded_at: datetime = Field(..., description="Upload timestamp")
    processed_at: Optional[datetime] = Field(None, description="Timestamp when processing completed")
    records_processed: Optional[int] = Field(None, description="Number of successfully processed records")
    records_failed: Optional[int] = Field(None, description="Number of failed records")
    processing_error: Optional[str] = Field(None, description="Error message if processing failed")
    upload_period: str = Field(..., description="Period in YYYY-MM format")


class ProcessingResult(BaseModel):
    """Detailed result of file processing."""
    file_id: str = Field(..., description="ID of the processed file")
    status: str = Field(..., description="Final processing status")
    records_processed: int = Field(..., description="Number of records processed successfully")
    records_failed: int = Field(..., description="Number of records that failed processing")
    employees_created: int = Field(..., description="Number of new employees created")
    scores_computed: int = Field(..., description="Number of performance scores computed")
    processing_time: float = Field(..., description="Processing time in seconds")
    error_details: List[str] = Field(default_factory=list, description="Detailed error messages if any")


class QueuedFile(BaseModel):
    """Information about a queued file."""
    file_id: str = Field(..., description="ID of the queued file")
    filename: str = Field(..., description="Name of the uploaded file")
    uploaded_at: datetime = Field(..., description="Upload timestamp")
    upload_period: str = Field(..., description="Period in YYYY-MM format")


class QueueStatus(BaseModel):
    """Status of the processing queue."""
    status_summary: Dict[str, int] = Field(..., description="Count of files by status")
    queued_files: List[QueuedFile] = Field(default_factory=list, description="List of queued files")
    processing_files: List[QueuedFile] = Field(default_factory=list, description="Files currently being processed")
