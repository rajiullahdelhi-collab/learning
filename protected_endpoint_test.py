#!/usr/bin/env python3
"""
Test JWT token access to protected endpoints
"""

import requests
import json

BASE_URL = "https://trackpro-6.preview.emergentagent.com/api"

# Use the token from our successful login
JWT_TOKEN = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJuZXd1c2VyMjAyNCIsImV4cCI6MTc2MDAyNjU1M30.i5YdCWYnQ9rOk3AcAUA23Um04wnLzBFiW7kfhbOHs9M"

def test_protected_endpoints():
    """Test various protected endpoints with JWT token"""
    print("=== Testing Protected Endpoints with JWT Token ===")
    
    headers = {"Authorization": JWT_TOKEN}
    
    # Test endpoints that should work for client role
    endpoints_to_test = [
        ("/me", "GET", "User profile endpoint"),
        ("/projects", "GET", "Projects listing (client should see their projects)"),
        ("/modules", "GET", "Modules listing (all users can read)"),
        ("/dashboard/stats", "GET", "Dashboard statistics (role-specific)")
    ]
    
    for endpoint, method, description in endpoints_to_test:
        print(f"\nTesting {method} {endpoint} - {description}")
        
        try:
            if method == "GET":
                response = requests.get(f"{BASE_URL}{endpoint}", headers=headers)
            else:
                continue
                
            print(f"Status: {response.status_code}")
            
            if response.status_code == 200:
                try:
                    data = response.json()
                    print(f"✅ SUCCESS: {description}")
                    if endpoint == "/dashboard/stats":
                        print(f"   Dashboard data: {json.dumps(data, indent=2)}")
                    elif endpoint == "/projects":
                        print(f"   Projects count: {len(data)}")
                    elif endpoint == "/modules":
                        print(f"   Modules count: {len(data)}")
                except json.JSONDecodeError:
                    print(f"✅ SUCCESS: {description} (non-JSON response)")
            else:
                print(f"❌ FAILED: {description} - Status {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data.get('detail')}")
                except:
                    print(f"   Error: {response.text}")
                    
        except requests.exceptions.RequestException as e:
            print(f"❌ NETWORK ERROR: {e}")

if __name__ == "__main__":
    test_protected_endpoints()