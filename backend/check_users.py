#!/usr/bin/env python3
"""
Quick script to check existing users in the database
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import get_db
from app.models.user import User

def main():
    db = next(get_db())
    try:
        users = db.query(User).all()
        print("Existing users in database:")
        print("-" * 50)
        for user in users:
            print(f"Username: {user.username}")
            print(f"Email: {user.email}")
            print(f"Role: {user.role.value}")
            print(f"Active: {user.is_active}")
            print("-" * 30)
    finally:
        db.close()

if __name__ == "__main__":
    main()
