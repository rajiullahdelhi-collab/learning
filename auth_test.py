#!/usr/bin/env python3
"""
Focused Authentication Testing for Project Tracking Application
Tests specific user registration and login as requested
"""

import requests
import json

# Configuration
BASE_URL = "https://trackpro-6.preview.emergentagent.com/api"

# Test user data as specified in the request
TEST_USER = {
    "username": "newuser2024",
    "email": "newuser@test.com",
    "password": "simplepass",
    "full_name": "New Test User",
    "role": "client"
}

def make_request(method, endpoint, headers=None, json_data=None):
    """Make HTTP request with error handling"""
    url = f"{BASE_URL}{endpoint}"
    try:
        if method.upper() == "GET":
            response = requests.get(url, headers=headers)
        elif method.upper() == "POST":
            response = requests.post(url, headers=headers, json=json_data)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"❌ Network error: {e}")
        return None

def test_user_registration():
    """Test user registration with specific credentials"""
    print("=== Testing User Registration ===")
    print(f"Registering user: {TEST_USER['username']} ({TEST_USER['email']})")
    
    response = make_request("POST", "/auth/register", json_data=TEST_USER)
    
    if response is None:
        print("❌ FAIL: Network error during registration")
        return False
        
    print(f"Response Status: {response.status_code}")
    print(f"Response Headers: {dict(response.headers)}")
    
    try:
        response_data = response.json()
        print(f"Response Body: {json.dumps(response_data, indent=2)}")
    except json.JSONDecodeError:
        print(f"Response Body (raw): {response.text}")
        response_data = None
    
    if response.status_code == 200:
        if response_data:
            # Check that hashed_password is not in response
            if "hashed_password" not in response_data:
                print("✅ PASS: Registration successful, no hashed_password in response")
                print(f"   User ID: {response_data.get('id')}")
                print(f"   Username: {response_data.get('username')}")
                print(f"   Role: {response_data.get('role')}")
                return True
            else:
                print("❌ FAIL: hashed_password found in registration response")
                return False
        else:
            print("❌ FAIL: Invalid JSON response from registration")
            return False
    elif response.status_code == 400:
        if response_data and "already registered" in response_data.get("detail", ""):
            print("✅ PASS: User already exists (expected for re-runs)")
            return True
        else:
            print(f"❌ FAIL: Registration failed with 400 - {response_data.get('detail') if response_data else response.text}")
            return False
    else:
        print(f"❌ FAIL: Registration failed with status {response.status_code}")
        return False

def test_user_login():
    """Test user login and JWT token generation"""
    print("\n=== Testing User Login ===")
    
    login_data = {
        "username": TEST_USER["username"],
        "password": TEST_USER["password"]
    }
    
    print(f"Logging in user: {login_data['username']}")
    
    response = make_request("POST", "/auth/login", json_data=login_data)
    
    if response is None:
        print("❌ FAIL: Network error during login")
        return None
        
    print(f"Response Status: {response.status_code}")
    print(f"Response Headers: {dict(response.headers)}")
    
    try:
        response_data = response.json()
        print(f"Response Body: {json.dumps(response_data, indent=2)}")
    except json.JSONDecodeError:
        print(f"Response Body (raw): {response.text}")
        response_data = None
    
    if response.status_code == 200:
        if response_data:
            token = response_data.get("access_token")
            token_type = response_data.get("token_type")
            user_info = response_data.get("user")
            
            if token and token_type and user_info:
                print("✅ PASS: Login successful with JWT token")
                print(f"   Token Type: {token_type}")
                print(f"   Token Length: {len(token)} characters")
                print(f"   User Role: {user_info.get('role')}")
                
                # Check that hashed_password is not in user response
                if "hashed_password" not in user_info:
                    print("✅ PASS: No hashed_password in login user response")
                else:
                    print("❌ FAIL: hashed_password found in login user response")
                
                return f"Bearer {token}"
            else:
                print("❌ FAIL: Missing token, token_type, or user info in response")
                return None
        else:
            print("❌ FAIL: Invalid JSON response from login")
            return None
    else:
        print(f"❌ FAIL: Login failed with status {response.status_code}")
        if response_data:
            print(f"   Error: {response_data.get('detail')}")
        return None

def test_jwt_token_validation(token):
    """Test JWT token validation by accessing protected endpoint"""
    print("\n=== Testing JWT Token Validation ===")
    
    if not token:
        print("❌ FAIL: No token available for validation")
        return False
    
    headers = {"Authorization": token}
    print(f"Testing token: {token[:20]}...")
    
    response = make_request("GET", "/me", headers=headers)
    
    if response is None:
        print("❌ FAIL: Network error during token validation")
        return False
        
    print(f"Response Status: {response.status_code}")
    
    try:
        response_data = response.json()
        print(f"Response Body: {json.dumps(response_data, indent=2)}")
    except json.JSONDecodeError:
        print(f"Response Body (raw): {response.text}")
        response_data = None
    
    if response.status_code == 200:
        if response_data:
            expected_username = TEST_USER["username"]
            expected_role = TEST_USER["role"]
            actual_username = response_data.get("username")
            actual_role = response_data.get("role")
            
            if actual_username == expected_username and actual_role == expected_role:
                print("✅ PASS: JWT token validation successful")
                print(f"   Username: {actual_username}")
                print(f"   Role: {actual_role}")
                return True
            else:
                print(f"❌ FAIL: User data mismatch - expected {expected_username}/{expected_role}, got {actual_username}/{actual_role}")
                return False
        else:
            print("❌ FAIL: Invalid JSON response from /me endpoint")
            return False
    elif response.status_code == 401:
        print("❌ FAIL: JWT token validation failed - Unauthorized")
        return False
    else:
        print(f"❌ FAIL: JWT token validation failed with status {response.status_code}")
        return False

def main():
    """Run focused authentication tests"""
    print("🚀 Starting Focused Authentication Testing")
    print(f"🌐 Testing API at: {BASE_URL}")
    print("="*60)
    
    # Test 1: User Registration
    registration_success = test_user_registration()
    
    # Test 2: User Login
    jwt_token = test_user_login()
    
    # Test 3: JWT Token Validation
    token_validation_success = False
    if jwt_token:
        token_validation_success = test_jwt_token_validation(jwt_token)
    
    # Summary
    print("\n" + "="*60)
    print("AUTHENTICATION TEST SUMMARY")
    print("="*60)
    
    tests = [
        ("User Registration", registration_success),
        ("User Login", jwt_token is not None),
        ("JWT Token Validation", token_validation_success)
    ]
    
    passed = sum(1 for _, success in tests if success)
    total = len(tests)
    
    for test_name, success in tests:
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
    
    print(f"\nOverall Result: {passed}/{total} tests passed ({(passed/total)*100:.1f}%)")
    
    if passed == total:
        print("🎉 All authentication tests passed!")
    else:
        print("⚠️  Some authentication tests failed - check details above")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)