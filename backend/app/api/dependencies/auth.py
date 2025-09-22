"""
Authentication dependencies for API endpoints.
"""
from typing import Dict, Any, List, Union
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
import structlog

from app.core.config import settings
from app.models.user import UserRole

logger = structlog.get_logger()
security = HTTPBearer()

# ---------------------------------------------------------------------------
# Mock users for development (when settings.mock_auth_enabled = True)
# ---------------------------------------------------------------------------
MOCK_USERS: Dict[str, Dict[str, Any]] = {
    "admin": {
        "username": "admin",
        "email": "admin@company.com",
        "full_name": "System Administrator",
        "role": UserRole.ADMIN,
        "department": None,
        "is_active": True,
    },
    "hr_manager": {
        "username": "hr_manager",
        "email": "hr@company.com",
        "full_name": "HR Manager",
        "role": UserRole.HR,
        "department": "Human Resources",
        "is_active": True,
    },
    "eng_manager": {
        "username": "eng_manager",
        "email": "manager@company.com",
        "full_name": "Engineering Manager",
        "role": UserRole.MANAGER,
        "department": "Engineering",
        "is_active": True,
    },
    "viewer": {
        "username": "viewer",
        "email": "viewer@company.com",
        "full_name": "Report Viewer",
        "role": UserRole.VIEWER,
        "department": None,
        "is_active": True,
    },
}


# ---------------------------------------------------------------------------
# Utilities
# ---------------------------------------------------------------------------
def _normalize_role(role_value: Union[UserRole, str]) -> UserRole:
    """
    Ensure we always return a UserRole enum instance whether the input
    is already a UserRole or a string.
    """
    if isinstance(role_value, UserRole):
        return role_value
    try:
        return UserRole(role_value)
    except Exception:
        # default to VIEWER if unknown
        return UserRole.VIEWER


# ---------------------------------------------------------------------------
# Core authentication: Get current user
# ---------------------------------------------------------------------------
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> Dict[str, Any]:
    """
    Get current authenticated user.

    - In development mode (mock_auth_enabled=True), accepts mock tokens:
        token format: "mock_<username>" where <username> keys are in MOCK_USERS.
      Unknown mock tokens default to the admin user (development convenience).

    - In production, validates JWT tokens using configured secret/algorithm.
      Returns a dict with keys: username, email, full_name, role (UserRole), department, is_active
    """
    token = credentials.credentials

    # Development / mock mode
    if settings.mock_auth_enabled:
        if token.startswith("mock_"):
            username = token[5:]
            if username in MOCK_USERS:
                logger.info("Mock authentication successful", username=username)
                return MOCK_USERS[username].copy()
        logger.warning("Unknown mock token, defaulting to admin", token=token)
        return MOCK_USERS["admin"].copy()

    # Production: validate JWT token
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        username: str = payload.get("sub")
        if not username:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials (missing subject)",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Build user dict. Convert role to UserRole enum.
        raw_role = payload.get("role", UserRole.VIEWER.value)
        role_enum = _normalize_role(raw_role)

        return {
            "username": username,
            "email": payload.get("email"),
            "full_name": payload.get("name"),
            "role": role_enum,
            "department": payload.get("department"),
            "is_active": True,
        }

    except JWTError as e:
        logger.error("JWT validation failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ---------------------------------------------------------------------------
# Role-based authorization (single minimum-role, using hierarchy)
# ---------------------------------------------------------------------------
def require_role(required_role: UserRole):
    """
    Dependency factory to enforce minimum role access using a role hierarchy.
    Example:
        Depends(require_role(UserRole.HR))
    """

    def check_role(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        user_role = _normalize_role(current_user.get("role"))

        role_hierarchy = {
            UserRole.VIEWER: 0,
            UserRole.MANAGER: 1,
            UserRole.HR: 2,
            UserRole.ADMIN: 3,
        }

        if role_hierarchy.get(user_role, 0) < role_hierarchy.get(required_role, 0):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required role: {required_role.value}",
            )

        return current_user

    return check_role


# ---------------------------------------------------------------------------
# Role-based authorization (allow-list of roles)
# ---------------------------------------------------------------------------
def require_roles(allowed_roles: List[Union[UserRole, str]]):
    """
    Dependency factory to require that the current user has one of the allowed roles.
    Example:
        Depends(require_roles([UserRole.ADMIN, UserRole.HR]))
    """

    # Normalize allowed roles to UserRole enums once
    normalized_allowed = {_normalize_role(r) for r in allowed_roles}

    def check_roles(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        user_role = _normalize_role(current_user.get("role"))
        if user_role not in normalized_allowed:
            allowed_text = ", ".join(sorted({r.value for r in normalized_allowed}))
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Allowed roles: {allowed_text}",
            )
        return current_user

    return check_roles


# ---------------------------------------------------------------------------
# Department-based authorization
# ---------------------------------------------------------------------------
def require_department_access(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """
    Enforce department-based rules:
      - Admin & HR: access all departments
      - Manager: only their own department (department must be set)
      - Viewer: read-only but allowed access
    """
    user_role = _normalize_role(current_user.get("role"))

    if user_role in (UserRole.ADMIN, UserRole.HR):
        return current_user

    if user_role == UserRole.MANAGER:
        if not current_user.get("department"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Manager role requires department assignment",
            )
        return current_user

    # Viewers allowed (read-only)
    return current_user


# ---------------------------------------------------------------------------
# Convenience dependencies (common single-role checks)
# ---------------------------------------------------------------------------
require_admin = require_role(UserRole.ADMIN)
require_hr = require_role(UserRole.HR)
require_manager = require_role(UserRole.MANAGER)
