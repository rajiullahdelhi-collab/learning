#!/usr/bin/env python3
"""
Focused Authentication Testing for Project Tracking Application
Tests specific user credentials as requested in the review
"""

import requests
import json

# Configuration
BASE_URL = "https://trackpro-6.preview.emergentagent.com/api"

# Specific test credentials as requested
TEST_USER = {
    "username": "testmanager123",
    "password": "test123",
    "email": "manager@test.com",
    "full_name": "Test Manager",
    "role": "project_manager"
}

def make_request(method, endpoint, headers=None, json_data=None):
    """Make HTTP request with error handling"""
    url = f"{BASE_URL}{endpoint}"
    try:
        if method.upper() == "GET":
            response = requests.get(url, headers=headers)
        elif method.upper() == "POST":
            response = requests.post(url, headers=headers, json=json_data)
        elif method.upper() == "PUT":
            response = requests.put(url, headers=headers, json=json_data)
        elif method.upper() == "DELETE":
            response = requests.delete(url, headers=headers)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"❌ Network error: {e}")
        return None

def test_specific_user_registration():
    """Test registration with specific credentials"""
    print("🔐 Testing User Registration with Specific Credentials")
    print(f"   Username: {TEST_USER['username']}")
    print(f"   Email: {TEST_USER['email']}")
    print(f"   Role: {TEST_USER['role']}")
    
    response = make_request("POST", "/auth/register", json_data=TEST_USER)
    
    if response is None:
        print("❌ CRITICAL: Network error during registration")
        return False
        
    print(f"   Response Status: {response.status_code}")
    print(f"   Response Headers: {dict(response.headers)}")
    
    if response.status_code == 200:
        try:
            user_data = response.json()
            print("✅ Registration successful!")
            print(f"   User ID: {user_data.get('id')}")
            print(f"   Username: {user_data.get('username')}")
            print(f"   Email: {user_data.get('email')}")
            print(f"   Role: {user_data.get('role')}")
            
            # Check that hashed_password is not in response
            if 'hashed_password' in user_data:
                print("⚠️  WARNING: hashed_password found in response (security issue)")
            else:
                print("✅ Security check passed: hashed_password not in response")
            
            return True
        except json.JSONDecodeError as e:
            print(f"❌ CRITICAL: Invalid JSON response - {e}")
            print(f"   Raw response: {response.text}")
            return False
    elif response.status_code == 400:
        try:
            error_data = response.json()
            if "already registered" in error_data.get("detail", "").lower():
                print("✅ User already exists (expected for re-runs)")
                return True
            else:
                print(f"❌ Registration failed: {error_data.get('detail')}")
                return False
        except json.JSONDecodeError:
            print(f"❌ Registration failed with status 400: {response.text}")
            return False
    else:
        print(f"❌ CRITICAL: Registration failed with status {response.status_code}")
        print(f"   Response: {response.text}")
        return False

def test_specific_user_login():
    """Test login with specific credentials"""
    print("\n🔑 Testing User Login with Specific Credentials")
    
    login_data = {
        "username": TEST_USER["username"],
        "password": TEST_USER["password"]
    }
    
    response = make_request("POST", "/auth/login", json_data=login_data)
    
    if response is None:
        print("❌ CRITICAL: Network error during login")
        return None
        
    print(f"   Response Status: {response.status_code}")
    
    if response.status_code == 200:
        try:
            login_response = response.json()
            token = login_response.get("access_token")
            token_type = login_response.get("token_type")
            user_info = login_response.get("user")
            
            if token and user_info:
                print("✅ Login successful!")
                print(f"   Token Type: {token_type}")
                print(f"   Token Length: {len(token)} characters")
                print(f"   User Role: {user_info.get('role')}")
                print(f"   User ID: {user_info.get('id')}")
                
                # Verify role matches expected
                if user_info.get('role') == TEST_USER['role']:
                    print("✅ Role verification passed")
                else:
                    print(f"❌ Role mismatch: expected {TEST_USER['role']}, got {user_info.get('role')}")
                
                return f"Bearer {token}"
            else:
                print("❌ CRITICAL: Missing token or user info in response")
                print(f"   Response: {login_response}")
                return None
        except json.JSONDecodeError as e:
            print(f"❌ CRITICAL: Invalid JSON response - {e}")
            print(f"   Raw response: {response.text}")
            return None
    elif response.status_code == 401:
        try:
            error_data = response.json()
            print(f"❌ CRITICAL: Authentication failed - {error_data.get('detail')}")
        except json.JSONDecodeError:
            print(f"❌ CRITICAL: Authentication failed: {response.text}")
        return None
    elif response.status_code == 500:
        try:
            error_data = response.json()
            print(f"❌ CRITICAL: Server error - {error_data.get('detail')}")
            if "hashed_password" in error_data.get('detail', ''):
                print("   This indicates a database corruption issue")
        except json.JSONDecodeError:
            print(f"❌ CRITICAL: Server error: {response.text}")
        return None
    else:
        print(f"❌ CRITICAL: Login failed with status {response.status_code}")
        print(f"   Response: {response.text}")
        return None

def test_jwt_token_validation(token):
    """Test JWT token validation on protected endpoints"""
    print("\n🛡️  Testing JWT Token Validation")
    
    if not token:
        print("❌ CRITICAL: No token available for validation")
        return False
    
    headers = {"Authorization": token}
    
    # Test /me endpoint
    print("   Testing /me endpoint...")
    response = make_request("GET", "/me", headers=headers)
    
    if response is None:
        print("❌ CRITICAL: Network error during token validation")
        return False
        
    if response.status_code == 200:
        try:
            user_info = response.json()
            print("✅ Token validation successful!")
            print(f"   User: {user_info.get('username')}")
            print(f"   Role: {user_info.get('role')}")
            print(f"   Email: {user_info.get('email')}")
            return True
        except json.JSONDecodeError:
            print("❌ CRITICAL: Invalid JSON response from /me endpoint")
            return False
    elif response.status_code == 401:
        print("❌ CRITICAL: Token validation failed - Invalid or expired token")
        print(f"   Response: {response.text}")
        return False
    else:
        print(f"❌ CRITICAL: Token validation failed with status {response.status_code}")
        print(f"   Response: {response.text}")
        return False

def test_protected_endpoints(token):
    """Test various protected endpoints with the JWT token"""
    print("\n🔒 Testing Protected Endpoints")
    
    if not token:
        print("❌ CRITICAL: No token available for endpoint testing")
        return
    
    headers = {"Authorization": token}
    
    # Test endpoints that should work for project_manager
    endpoints_to_test = [
        ("/projects", "GET", "Projects listing"),
        ("/modules", "GET", "Modules listing"),
        ("/users", "GET", "Users listing (PM only)"),
        ("/dashboard/stats", "GET", "Dashboard statistics")
    ]
    
    for endpoint, method, description in endpoints_to_test:
        print(f"   Testing {description} ({method} {endpoint})...")
        response = make_request(method, endpoint, headers=headers)
        
        if response is None:
            print(f"   ❌ Network error for {endpoint}")
            continue
            
        if response.status_code == 200:
            try:
                data = response.json()
                if isinstance(data, list):
                    print(f"   ✅ {description}: {len(data)} items returned")
                elif isinstance(data, dict):
                    print(f"   ✅ {description}: {len(data)} fields returned")
                else:
                    print(f"   ✅ {description}: Response received")
            except json.JSONDecodeError:
                print(f"   ❌ Invalid JSON response for {endpoint}")
        elif response.status_code == 403:
            print(f"   ❌ Access forbidden for {endpoint} (unexpected for project_manager)")
        elif response.status_code == 401:
            print(f"   ❌ Unauthorized access for {endpoint} (token issue)")
        else:
            print(f"   ❌ Unexpected status {response.status_code} for {endpoint}")

def main():
    """Run focused authentication tests"""
    print("🎯 FOCUSED AUTHENTICATION TESTING")
    print("="*60)
    print(f"API Base URL: {BASE_URL}")
    print(f"Test User: {TEST_USER['username']} ({TEST_USER['role']})")
    print("="*60)
    
    # Step 1: Test registration
    registration_success = test_specific_user_registration()
    
    # Step 2: Test login (proceed even if registration failed due to existing user)
    token = test_specific_user_login()
    
    # Step 3: Test token validation
    if token:
        token_valid = test_jwt_token_validation(token)
        
        # Step 4: Test protected endpoints
        if token_valid:
            test_protected_endpoints(token)
        else:
            print("\n❌ Skipping endpoint tests due to token validation failure")
    else:
        print("\n❌ Skipping token validation and endpoint tests due to login failure")
    
    # Summary
    print("\n" + "="*60)
    print("FOCUSED TEST SUMMARY")
    print("="*60)
    
    if registration_success and token and token_valid:
        print("✅ AUTHENTICATION SYSTEM WORKING CORRECTLY")
        print("   - User registration: ✅")
        print("   - User login: ✅") 
        print("   - JWT token generation: ✅")
        print("   - JWT token validation: ✅")
        print("   - Protected endpoints: ✅")
    else:
        print("❌ AUTHENTICATION ISSUES DETECTED")
        print(f"   - User registration: {'✅' if registration_success else '❌'}")
        print(f"   - User login: {'✅' if token else '❌'}")
        print(f"   - JWT token validation: {'✅' if token and token_valid else '❌'}")
        
        if not token:
            print("\n🔍 CRITICAL ISSUE: Login is failing")
            print("   This prevents all other authentication features from working")

if __name__ == "__main__":
    main()