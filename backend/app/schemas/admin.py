"""
Pydantic schemas for admin operations.
"""
from typing import Dict, Any, Optional
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class ComputationConfigResponse(BaseModel):
    """Computation configuration response."""
    id: str = Field(..., description="Configuration ID")
    name: str = Field(..., description="Configuration name")
    description: Optional[str] = Field(None, description="Configuration description")
    weights: Dict[str, float] = Field(..., description="Scoring weights")
    thresholds: Dict[str, Any] = Field(..., description="Threshold configurations")
    created_by: str = Field(..., description="Creator username")
    active: bool = Field(..., description="Whether configuration is active")
    created_at: datetime = Field(..., description="Creation timestamp")
    
    class Config:
        from_attributes = True


class CreateComputationConfigRequest(BaseModel):
    """Request to create new computation configuration."""
    name: str = Field(..., min_length=1, max_length=100, description="Configuration name")
    description: Optional[str] = Field(None, max_length=1000, description="Configuration description")
    weights: Dict[str, float] = Field(..., description="Scoring weights (must sum to 1.0)")
    thresholds: Dict[str, Any] = Field(..., description="Threshold configurations")
    active: bool = Field(default=False, description="Set as active configuration")
