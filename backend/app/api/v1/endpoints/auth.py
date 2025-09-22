"""
Authentication endpoints for login and token management.
"""
from datetime import datetime, timedelta
from typing import Dict, Any

from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordRequestForm
from jose import jwt
import structlog

from app.core.config import settings
from app.schemas.auth import Token, LoginResponse
from app.api.dependencies.auth import MOCK_USERS, get_current_user

router = APIRouter()
logger = structlog.get_logger()


def create_access_token(data: Dict[str, Any], expires_delta: timedelta = None) -> str:
    """Create JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)
    return encoded_jwt


@router.post("/login", response_model=LoginResponse)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """
    Login endpoint for development and testing.
    
    In production, this would integrate with OIDC/SAML provider.
    For development, accepts mock credentials.
    """
    if not settings.mock_auth_enabled:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Authentication is handled by external OIDC/SAML provider"
        )
    
    # Check mock credentials
    username = form_data.username
    password = form_data.password
    
    # Simple mock authentication - password should be "password"
    if username not in MOCK_USERS or password != "password":
        logger.warning("Failed login attempt", username=username)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = MOCK_USERS[username]
    
    # Create access token
    access_token_expires = timedelta(minutes=settings.access_token_expire_minutes)
    access_token = create_access_token(
        data={
            "sub": user["username"],
            "email": user["email"],
            "name": user["full_name"],
            "role": user["role"].value,
            "department": user["department"]
        },
        expires_delta=access_token_expires
    )
    
    logger.info("User logged in successfully", username=username, role=user["role"].value)
    
    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.access_token_expire_minutes * 60,
        user_info={
            "username": user["username"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"].value,
            "department": user["department"]
        }
    )


@router.get("/me")
async def get_current_user_info(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Get current user information."""
    return {
        "username": current_user["username"],
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "role": current_user["role"].value if hasattr(current_user["role"], "value") else current_user["role"],
        "department": current_user["department"],
        "is_active": current_user["is_active"]
    }


@router.post("/logout")
async def logout():
    """
    Logout endpoint.
    
    In JWT-based auth, logout is typically handled client-side by discarding the token.
    In production with OIDC/SAML, this would redirect to the provider's logout endpoint.
    """
    return {"message": "Logged out successfully"}


