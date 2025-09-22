"""
Pydantic schemas for file upload operations.
"""
from typing import List, Optional, Dict, Any
from datetime import datetime

from pydantic import BaseModel, Field


class ValidationError(BaseModel):
    """Validation error details."""
    row: Optional[int] = Field(None, description="Row number where error occurred")
    column: Optional[str] = Field(None, description="Column name with error")
    message: str = Field(..., description="Error message")
    severity: str = Field("error", description="Error severity: error, warning")


class ValidationReport(BaseModel):
    """File validation report."""
    valid: bool = Field(..., description="Whether file passed validation")
    errors: List[ValidationError] = Field(default_factory=list, description="Validation errors")
    warnings: List[ValidationError] = Field(default_factory=list, description="Validation warnings")
    total_rows: int = Field(0, description="Total number of data rows")
    valid_rows: int = Field(0, description="Number of valid rows")
    
    @property
    def has_critical_errors(self) -> bool:
        """Check if there are critical errors that prevent processing."""
        return len([e for e in self.errors if e.severity == "error"]) > 0


class UploadResponse(BaseModel):
    """Response for file upload operations."""
    file_id: str = Field(..., description="Unique file identifier")
    filename: str = Field(..., description="Original filename")
    status: str = Field(..., description="Upload status")
    validation_report: ValidationReport = Field(..., description="File validation results")
    correlation_id: str = Field(..., description="Request correlation ID")
    message: str = Field(..., description="Human-readable status message")


class FileStatus(BaseModel):
    """File processing status."""
    file_id: str
    filename: str
    status: str
    uploaded_at: datetime
    processed_at: Optional[datetime] = None
    records_processed: Optional[int] = None
    records_failed: Optional[int] = None
    processing_error: Optional[str] = None
    validation_errors: Optional[List[ValidationError]] = None
    validation_warnings: Optional[List[ValidationError]] = None
