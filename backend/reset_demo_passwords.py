#!/usr/bin/env python3
"""
Reset demo user passwords to known values
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from passlib.context import CryptContext
from app.core.database import get_db
from app.models.user import User

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def main():
    db = next(get_db())
    try:
        # Reset passwords for demo users
        demo_users = [
            {"username": "admin", "password": "admin123"},
            {"username": "hr_manager", "password": "hr123"},
            {"username": "dept_manager", "password": "manager123"},
            {"username": "viewer", "password": "viewer123"}
        ]
        
        for user_data in demo_users:
            user = db.query(User).filter(User.username == user_data["username"]).first()
            if user:
                user.hashed_password = hash_password(user_data["password"])
                print(f"Updated password for {user.username}")
            else:
                print(f"User {user_data['username']} not found")
        
        db.commit()
        print("\nDemo credentials updated successfully!")
        print("=" * 50)
        print("DEMO CREDENTIALS:")
        print("Admin: admin / admin123")
        print("HR Manager: hr_manager / hr123") 
        print("Department Manager: dept_manager / manager123")
        print("Viewer: viewer / viewer123")
        print("=" * 50)
        
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
