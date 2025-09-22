"""
Database initialization script to create tables and seed initial data.
"""
import sys
import os
from pathlib import Path

# Add the backend directory to the Python path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy.orm import Session
from app.core.database import engine, SessionLocal, Base
from app.core.auth import create_user
from app.models.user import User, UserRole
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def init_database():
    """Initialize database with tables and seed data."""
    logger.info("Creating database tables...")
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created successfully")
    
    # Create session
    db: Session = SessionLocal()
    
    try:
        # Check if admin user already exists
        admin_user = db.query(User).filter(User.username == "admin").first()
        if not admin_user:
            logger.info("Creating default admin user...")
            admin_user = create_user(
                db=db,
                username="admin",
                email="admin@company.com",
                full_name="System Administrator",
                password="admin123",
                role=UserRole.ADMIN.value
            )
            logger.info(f"Admin user created: {admin_user.username}")
        else:
            logger.info("Admin user already exists")
        
        # Create additional test users
        test_users = [
            {
                "username": "hr_manager",
                "email": "hr@company.com",
                "full_name": "HR Manager",
                "password": "hr123",
                "role": UserRole.HR.value
            },
            {
                "username": "dept_manager",
                "email": "manager@company.com",
                "full_name": "Department Manager",
                "password": "manager123",
                "role": UserRole.MANAGER.value
            },
            {
                "username": "viewer",
                "email": "viewer@company.com",
                "full_name": "Report Viewer",
                "password": "viewer123",
                "role": UserRole.VIEWER.value
            }
        ]
        
        for user_data in test_users:
            existing_user = db.query(User).filter(User.username == user_data["username"]).first()
            if not existing_user:
                user = create_user(db=db, **user_data)
                logger.info(f"Test user created: {user.username}")
            else:
                logger.info(f"Test user already exists: {user_data['username']}")
        
        logger.info("Database initialization completed successfully")
        
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    init_database()
