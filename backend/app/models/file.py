"""
File upload and storage models.
"""
from datetime import datetime
from typing import Optional

from sqlalchemy import Column, String, DateTime, Integer, Text
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.core.database import Base


class UploadedFile(Base):
    """Metadata for uploaded performance data files."""
    
    __tablename__ = "uploaded_files"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=False)  # Size in bytes
    content_type = Column(String(100), nullable=False)
    checksum = Column(String(64), nullable=False, index=True)  # SHA-256 hash
    
    # S3/MinIO storage information
    s3_bucket = Column(String(100), nullable=False)
    s3_key = Column(String(500), nullable=False)
    s3_path = Column(String(1000), nullable=False)
    
    # Upload metadata
    uploader = Column(String(100), nullable=False)  # User ID who uploaded
    upload_period = Column(String(7), nullable=False, index=True)  # YYYY-MM format
    
    # Processing status
    processing_status = Column(String(20), default="pending", nullable=False, index=True)
    processing_error = Column(Text)  # Error message if processing failed
    records_processed = Column(Integer, default=0)
    records_failed = Column(Integer, default=0)
    
    # Validation results
    validation_errors = Column(Text)  # JSON string of validation errors
    validation_warnings = Column(Text)  # JSON string of validation warnings
    
    # Timestamps
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    processed_at = Column(DateTime)
    
    # Relationships
    performance_records = relationship("PerformanceRecord", back_populates="source_file")
    
    def __repr__(self):
        return f"<UploadedFile(filename={self.filename}, status={self.processing_status})>"
