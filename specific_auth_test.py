#!/usr/bin/env python3
"""
Specific Authentication Flow Test for testmanager123/test123
Testing the exact credentials mentioned in the review request
"""

import requests
import json

# Configuration
BASE_URL = "https://trackpro-6.preview.emergentagent.com/api"

def test_specific_login():
    """Test login with specific credentials: testmanager123/test123"""
    print("🔐 Testing Specific Authentication Flow")
    print("="*60)
    
    # Test credentials from the request
    login_data = {
        "username": "testmanager123",
        "password": "test123"
    }
    
    print(f"1. Testing POST {BASE_URL}/auth/login")
    print(f"   Credentials: {login_data['username']}/{login_data['password']}")
    
    try:
        response = requests.post(f"{BASE_URL}/auth/login", json=login_data)
        print(f"   Status Code: {response.status_code}")
        print(f"   Response Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            try:
                login_response = response.json()
                print(f"   ✅ Login Successful!")
                print(f"   Response: {json.dumps(login_response, indent=2)}")
                
                # Extract token for further testing
                token = login_response.get("access_token")
                user_info = login_response.get("user")
                
                if token and user_info:
                    print(f"\n2. Testing /api/me endpoint with JWT token")
                    headers = {"Authorization": f"Bearer {token}"}
                    
                    me_response = requests.get(f"{BASE_URL}/me", headers=headers)
                    print(f"   Status Code: {me_response.status_code}")
                    
                    if me_response.status_code == 200:
                        me_data = me_response.json()
                        print(f"   ✅ /me endpoint working!")
                        print(f"   User Data: {json.dumps(me_data, indent=2)}")
                    else:
                        print(f"   ❌ /me endpoint failed: {me_response.text}")
                    
                    # Test other protected endpoints
                    print(f"\n3. Testing other protected endpoints")
                    
                    endpoints_to_test = [
                        "/projects",
                        "/modules", 
                        "/dashboard/stats",
                        "/users"
                    ]
                    
                    for endpoint in endpoints_to_test:
                        test_response = requests.get(f"{BASE_URL}{endpoint}", headers=headers)
                        status_symbol = "✅" if test_response.status_code == 200 else "❌" if test_response.status_code == 403 else "⚠️"
                        print(f"   {status_symbol} {endpoint}: {test_response.status_code}")
                        
                        if test_response.status_code == 200:
                            try:
                                data = test_response.json()
                                if isinstance(data, list):
                                    print(f"      → Returned {len(data)} items")
                                elif isinstance(data, dict):
                                    print(f"      → Keys: {list(data.keys())}")
                            except:
                                print(f"      → Response length: {len(test_response.text)} chars")
                        elif test_response.status_code != 403:
                            print(f"      → Error: {test_response.text[:100]}")
                
                else:
                    print(f"   ❌ Missing token or user info in response")
                    
            except json.JSONDecodeError as e:
                print(f"   ❌ Invalid JSON response: {e}")
                print(f"   Raw response: {response.text}")
        else:
            print(f"   ❌ Login Failed!")
            print(f"   Error Response: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"   ❌ Network Error: {e}")

def test_registration_attempt():
    """Test if we can register the testmanager123 user"""
    print(f"\n4. Testing user registration for testmanager123")
    
    register_data = {
        "username": "testmanager123",
        "email": "manager@test.com", 
        "full_name": "Test Manager",
        "password": "test123",
        "role": "project_manager"
    }
    
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json=register_data)
        print(f"   Status Code: {response.status_code}")
        
        if response.status_code == 200:
            print(f"   ✅ Registration successful (user was created)")
            print(f"   Response: {response.json()}")
        elif response.status_code == 400:
            print(f"   ✅ User already exists (expected for existing user)")
            print(f"   Response: {response.text}")
        else:
            print(f"   ❌ Registration failed: {response.text}")
            
    except requests.exceptions.RequestException as e:
        print(f"   ❌ Network Error: {e}")

if __name__ == "__main__":
    test_specific_login()
    test_registration_attempt()
    
    print(f"\n" + "="*60)
    print("🎯 SPECIFIC AUTHENTICATION TEST COMPLETE")
    print("="*60)