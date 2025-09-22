#!/usr/bin/env python3
"""
Simple standalone auth test
"""
import requests
import json

def test_backend():
    print("Testing backend connection...")
    
    # Test health endpoint
    try:
        response = requests.get("http://localhost:8000/health")
        print(f"Health check: {response.status_code}")
        if response.status_code == 200:
            print("✓ Backend is running")
        else:
            print("✗ Backend health check failed")
            return False
    except Exception as e:
        print(f"✗ Cannot connect to backend: {e}")
        return False
    
    # Test login
    try:
        login_data = {"username": "admin", "password": "admin123"}
        response = requests.post(
            "http://localhost:8000/api/v1/auth/login",
            json=login_data,
            headers={"Content-Type": "application/json"}
        )
        print(f"Login test: {response.status_code}")
        print(f"Response: {response.text[:200]}")
        
        if response.status_code == 200:
            print("✓ Login working")
            return True
        else:
            print("✗ Login failed")
            return False
            
    except Exception as e:
        print(f"✗ Login test error: {e}")
        return False

if __name__ == "__main__":
    test_backend()
