"""
Reset admin user password script.
"""
import sys
import os
from pathlib import Path

# Add the backend directory to the Python path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.core.auth import get_password_hash
from app.models.user import User, UserRole
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def reset_admin_password():
    """Reset admin user password."""
    db: Session = SessionLocal()
    
    try:
        # Find admin user
        admin_user = db.query(User).filter(User.username == "admin").first()
        
        if admin_user:
            # Update password
            new_password = "admin123"
            admin_user.hashed_password = get_password_hash(new_password)
            db.commit()
            logger.info(f"Admin password reset successfully for user: {admin_user.username}")
        else:
            # Create new admin user
            from app.core.auth import create_user
            admin_user = create_user(
                db=db,
                username="admin",
                email="admin@company.com",
                full_name="System Administrator",
                password="admin123",
                role=UserRole.ADMIN.value
            )
            logger.info(f"New admin user created: {admin_user.username}")
        
        # Verify the password works
        from app.core.auth import verify_password
        if verify_password("admin123", admin_user.hashed_password):
            logger.info("Password verification successful!")
        else:
            logger.error("Password verification failed!")
            
    except Exception as e:
        logger.error(f"Error resetting admin password: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    reset_admin_password()
