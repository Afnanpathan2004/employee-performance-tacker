#!/usr/bin/env python3
"""
Test login functionality directly
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from passlib.context import CryptContext
from app.core.database import get_db
from app.models.user import User
from app.core.auth import authenticate_user, verify_password

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def test_password_verification():
    db = next(get_db())
    try:
        # Test each user
        test_users = [
            {"username": "admin", "password": "admin123"},
            {"username": "hr_manager", "password": "hr123"},
            {"username": "dept_manager", "password": "manager123"},
            {"username": "viewer", "password": "viewer123"}
        ]
        
        print("Testing password verification:")
        print("=" * 50)
        
        for user_data in test_users:
            user = db.query(User).filter(User.username == user_data["username"]).first()
            if user:
                print(f"\nTesting user: {user.username}")
                print(f"Stored hash: {user.hashed_password[:50]}...")
                
                # Test password verification directly
                is_valid = verify_password(user_data["password"], user.hashed_password)
                print(f"Password verification: {'✓ PASS' if is_valid else '✗ FAIL'}")
                
                # Test authenticate_user function
                auth_user = authenticate_user(db, user_data["username"], user_data["password"])
                print(f"Authentication: {'✓ PASS' if auth_user else '✗ FAIL'}")
                
                # Test with wrong password
                wrong_auth = authenticate_user(db, user_data["username"], "wrongpassword")
                print(f"Wrong password test: {'✓ PASS' if not wrong_auth else '✗ FAIL'}")
            else:
                print(f"User {user_data['username']} not found!")
                
    except Exception as e:
        print(f"Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    test_password_verification()
