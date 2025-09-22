#!/usr/bin/env python3
"""
Test login API endpoint directly
"""
import requests
import json

def test_login_api():
    base_url = "http://localhost:8000"
    
    # Test users
    test_users = [
        {"username": "admin", "password": "admin123"},
        {"username": "hr_manager", "password": "hr123"},
        {"username": "dept_manager", "password": "manager123"},
        {"username": "viewer", "password": "viewer123"}
    ]
    
    print("Testing login API endpoint:")
    print("=" * 50)
    
    for user_data in test_users:
        print(f"\nTesting login for: {user_data['username']}")
        
        try:
            response = requests.post(
                f"{base_url}/api/v1/auth/login",
                json=user_data,
                headers={"Content-Type": "application/json"}
            )
            
            print(f"Status Code: {response.status_code}")
            print(f"Response Headers: {dict(response.headers)}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"✓ SUCCESS - Token received")
                print(f"User: {data.get('user', {}).get('username')}")
                print(f"Role: {data.get('user', {}).get('role')}")
            else:
                print(f"✗ FAILED")
                try:
                    error_data = response.json()
                    print(f"Error: {error_data}")
                except:
                    print(f"Raw response: {response.text}")
                    
        except requests.exceptions.ConnectionError:
            print("✗ CONNECTION ERROR - Backend server not running?")
        except Exception as e:
            print(f"✗ ERROR: {e}")

if __name__ == "__main__":
    test_login_api()
