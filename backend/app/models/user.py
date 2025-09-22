"""
User model for authentication and authorization.
"""
from datetime import datetime
import uuid
from enum import Enum as PyEnum  # ✅ Use Python Enum

from sqlalchemy import Column, String, DateTime, Boolean, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class UserRole(str, PyEnum):  # ✅ Inherit from Python's Enum
    """User role enumeration."""
    ADMIN = "admin"
    HR = "hr"
    MANAGER = "manager"
    VIEWER = "viewer"
    SYSTEM = "system"


class User(Base):
    """User model for authentication and RBAC."""
    
    __tablename__ = "users"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    
    # Authentication
    hashed_password = Column(String(255))  # Optional for SSO users
    is_active = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=False, nullable=False)
    
    # Authorization
    role = Column(
        Enum(UserRole, native_enum=False),  # ✅ Stores enum as string
        nullable=False,
        default=UserRole.VIEWER
    )
    department = Column(String(100))  # For managers - limits access to their department
    
    # SSO integration
    external_id = Column(String(255), unique=True, index=True)  # ID from OIDC/SAML provider
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_login = Column(DateTime)
    
    # Relationships
    hr_actions = relationship("HRAction", back_populates="created_by_user")
    
    def __repr__(self):
        return f"<User(username={self.username}, role={self.role.value})>"
