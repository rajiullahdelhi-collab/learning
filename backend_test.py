#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Project Tracking & Client Implementation Management Application
Tests JWT authentication, role-based access control, and all API endpoints
"""

import requests
import json
import os
from pathlib import Path
import tempfile
import time

# Configuration
BASE_URL = "https://trackpro-6.preview.emergentagent.com/api"
TEST_RESULTS = []

class TestResult:
    def __init__(self, test_name, status, message, details=None):
        self.test_name = test_name
        self.status = status  # "PASS", "FAIL", "ERROR"
        self.message = message
        self.details = details or {}

def log_test(test_name, status, message, details=None):
    result = TestResult(test_name, status, message, details)
    TEST_RESULTS.append(result)
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"{status_symbol} {test_name}: {message}")
    if details:
        print(f"   Details: {details}")

def make_request(method, endpoint, headers=None, json_data=None, files=None):
    """Make HTTP request with error handling"""
    url = f"{BASE_URL}{endpoint}"
    try:
        if method.upper() == "GET":
            response = requests.get(url, headers=headers)
        elif method.upper() == "POST":
            if files:
                response = requests.post(url, headers=headers, files=files, data=json_data)
            else:
                response = requests.post(url, headers=headers, json=json_data)
        elif method.upper() == "PUT":
            response = requests.put(url, headers=headers, json=json_data)
        elif method.upper() == "DELETE":
            response = requests.delete(url, headers=headers)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        return None

# Test Data
import time
timestamp = str(int(time.time()))

TEST_USERS = {
    "project_manager": {
        "username": f"pm_sarah_{timestamp}",
        "email": f"sarah.{timestamp}@company.com",
        "full_name": "Sarah Jones",
        "password": "SecurePass123!",
        "role": "project_manager"
    },
    "implementation_engineer": {
        "username": f"eng_mike_{timestamp}",
        "email": f"mike.{timestamp}@company.com", 
        "full_name": "Mike Wilson",
        "password": "SecurePass456!",
        "role": "implementation_engineer"
    },
    "client": {
        "username": f"client_acme_{timestamp}",
        "email": f"contact.{timestamp}@acmecorp.com",
        "full_name": "ACME Corporation",
        "password": "SecurePass789!",
        "role": "client"
    }
}

# Global variables to store tokens and user data
USER_TOKENS = {}
USER_DATA = {}

def test_user_registration():
    """Test user registration for all roles"""
    print("\n=== Testing User Registration ===")
    
    for role, user_data in TEST_USERS.items():
        response = make_request("POST", "/auth/register", json_data=user_data)
        
        if response is None:
            log_test(f"Register {role}", "ERROR", "Network error during registration")
            continue
            
        if response.status_code == 201 or response.status_code == 200:
            try:
                user_info = response.json()
                USER_DATA[role] = user_info
                log_test(f"Register {role}", "PASS", f"Successfully registered {role}", 
                        {"user_id": user_info.get("id"), "username": user_info.get("username")})
            except json.JSONDecodeError:
                log_test(f"Register {role}", "FAIL", "Invalid JSON response from registration")
        elif response.status_code == 400:
            # User might already exist, try to continue with login
            log_test(f"Register {role}", "PASS", f"User {role} already exists (expected for re-runs)")
        else:
            log_test(f"Register {role}", "FAIL", f"Registration failed with status {response.status_code}", 
                    {"response": response.text})

def test_user_login():
    """Test user login and JWT token generation"""
    print("\n=== Testing User Login & JWT Authentication ===")
    
    for role, user_data in TEST_USERS.items():
        login_data = {
            "username": user_data["username"],
            "password": user_data["password"]
        }
        
        response = make_request("POST", "/auth/login", json_data=login_data)
        
        if response is None:
            log_test(f"Login {role}", "ERROR", "Network error during login")
            continue
            
        if response.status_code == 200:
            try:
                login_response = response.json()
                token = login_response.get("access_token")
                user_info = login_response.get("user")
                
                if token and user_info:
                    USER_TOKENS[role] = f"Bearer {token}"
                    USER_DATA[role] = user_info
                    log_test(f"Login {role}", "PASS", f"Successfully logged in {role}", 
                            {"token_type": login_response.get("token_type"), 
                             "user_role": user_info.get("role")})
                else:
                    log_test(f"Login {role}", "FAIL", "Missing token or user info in response")
            except json.JSONDecodeError:
                log_test(f"Login {role}", "FAIL", "Invalid JSON response from login")
        else:
            log_test(f"Login {role}", "FAIL", f"Login failed with status {response.status_code}", 
                    {"response": response.text})

def test_jwt_token_validation():
    """Test JWT token validation by accessing protected endpoints"""
    print("\n=== Testing JWT Token Validation ===")
    
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("GET", "/me", headers=headers)
        
        if response is None:
            log_test(f"JWT Validation {role}", "ERROR", "Network error during token validation")
            continue
            
        if response.status_code == 200:
            try:
                user_info = response.json()
                expected_role = TEST_USERS[role]["role"]
                actual_role = user_info.get("role")
                
                if actual_role == expected_role:
                    log_test(f"JWT Validation {role}", "PASS", f"Token validation successful for {role}")
                else:
                    log_test(f"JWT Validation {role}", "FAIL", f"Role mismatch: expected {expected_role}, got {actual_role}")
            except json.JSONDecodeError:
                log_test(f"JWT Validation {role}", "FAIL", "Invalid JSON response from /me endpoint")
        else:
            log_test(f"JWT Validation {role}", "FAIL", f"Token validation failed with status {response.status_code}")

def test_role_based_access_control():
    """Test role-based access control for different endpoints"""
    print("\n=== Testing Role-based Access Control ===")
    
    # Test access to users endpoint (only project_manager should have access)
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("GET", "/users", headers=headers)
        
        if response is None:
            log_test(f"RBAC Users {role}", "ERROR", "Network error during RBAC test")
            continue
            
        if role == "project_manager":
            if response.status_code == 200:
                log_test(f"RBAC Users {role}", "PASS", "Project manager can access users endpoint")
            else:
                log_test(f"RBAC Users {role}", "FAIL", f"Project manager denied access to users endpoint: {response.status_code}")
        else:
            if response.status_code == 403:
                log_test(f"RBAC Users {role}", "PASS", f"{role} correctly denied access to users endpoint")
            elif response.status_code == 200:
                log_test(f"RBAC Users {role}", "FAIL", f"{role} incorrectly granted access to users endpoint")
            else:
                log_test(f"RBAC Users {role}", "FAIL", f"Unexpected response for {role}: {response.status_code}")

def test_module_management():
    """Test module CRUD operations with role-based access"""
    print("\n=== Testing Module Management ===")
    
    module_data = {
        "name": "Customer Relationship Management",
        "description": "CRM module for managing customer interactions and data"
    }
    
    created_module_id = None
    
    # Test module creation (only project_manager should be able to create)
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("POST", "/modules", headers=headers, json_data=module_data)
        
        if response is None:
            log_test(f"Create Module {role}", "ERROR", "Network error during module creation")
            continue
            
        if role == "project_manager":
            if response.status_code in [200, 201]:
                try:
                    module_info = response.json()
                    created_module_id = module_info.get("id")
                    log_test(f"Create Module {role}", "PASS", "Project manager can create modules", 
                            {"module_id": created_module_id})
                except json.JSONDecodeError:
                    log_test(f"Create Module {role}", "FAIL", "Invalid JSON response from module creation")
            else:
                log_test(f"Create Module {role}", "FAIL", f"Project manager denied module creation: {response.status_code}")
        else:
            if response.status_code == 403:
                log_test(f"Create Module {role}", "PASS", f"{role} correctly denied module creation access")
            else:
                log_test(f"Create Module {role}", "FAIL", f"Unexpected response for {role}: {response.status_code}")
    
    # Test module listing (all authenticated users should be able to read)
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("GET", "/modules", headers=headers)
        
        if response is None:
            log_test(f"List Modules {role}", "ERROR", "Network error during module listing")
            continue
            
        if response.status_code == 200:
            try:
                modules = response.json()
                log_test(f"List Modules {role}", "PASS", f"{role} can list modules", 
                        {"module_count": len(modules)})
            except json.JSONDecodeError:
                log_test(f"List Modules {role}", "FAIL", "Invalid JSON response from module listing")
        else:
            log_test(f"List Modules {role}", "FAIL", f"Module listing failed for {role}: {response.status_code}")
    
    # Test module update (only project_manager should be able to update)
    if created_module_id:
        update_data = {
            "name": "Updated CRM Module",
            "description": "Updated description for CRM module"
        }
        
        for role in USER_TOKENS:
            headers = {"Authorization": USER_TOKENS[role]}
            response = make_request("PUT", f"/modules/{created_module_id}", headers=headers, json_data=update_data)
            
            if response is None:
                log_test(f"Update Module {role}", "ERROR", "Network error during module update")
                continue
                
            if role == "project_manager":
                if response.status_code == 200:
                    log_test(f"Update Module {role}", "PASS", "Project manager can update modules")
                else:
                    log_test(f"Update Module {role}", "FAIL", f"Project manager denied module update: {response.status_code}")
            else:
                if response.status_code == 403:
                    log_test(f"Update Module {role}", "PASS", f"{role} correctly denied module update access")
                else:
                    log_test(f"Update Module {role}", "FAIL", f"Unexpected response for {role}: {response.status_code}")

def test_project_management():
    """Test project management functionality"""
    print("\n=== Testing Project Management ===")
    
    # Get client ID for project creation
    client_id = USER_DATA.get("client", {}).get("id")
    if not client_id:
        log_test("Project Management Setup", "ERROR", "Client ID not available for project creation")
        return
    
    project_data = {
        "name": "ACME Corp Implementation",
        "description": "Full system implementation for ACME Corporation",
        "client_id": client_id,
        "modules": []
    }
    
    created_project_id = None
    
    # Test project creation (only project_manager should be able to create)
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("POST", "/projects", headers=headers, json_data=project_data)
        
        if response is None:
            log_test(f"Create Project {role}", "ERROR", "Network error during project creation")
            continue
            
        if role == "project_manager":
            if response.status_code in [200, 201]:
                try:
                    project_info = response.json()
                    created_project_id = project_info.get("id")
                    log_test(f"Create Project {role}", "PASS", "Project manager can create projects", 
                            {"project_id": created_project_id})
                except json.JSONDecodeError:
                    log_test(f"Create Project {role}", "FAIL", "Invalid JSON response from project creation")
            else:
                log_test(f"Create Project {role}", "FAIL", f"Project manager denied project creation: {response.status_code}")
        else:
            if response.status_code == 403:
                log_test(f"Create Project {role}", "PASS", f"{role} correctly denied project creation access")
            else:
                log_test(f"Create Project {role}", "FAIL", f"Unexpected response for {role}: {response.status_code}")
    
    # Test project listing with role-based filtering
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("GET", "/projects", headers=headers)
        
        if response is None:
            log_test(f"List Projects {role}", "ERROR", "Network error during project listing")
            continue
            
        if response.status_code == 200:
            try:
                projects = response.json()
                log_test(f"List Projects {role}", "PASS", f"{role} can list projects", 
                        {"project_count": len(projects)})
            except json.JSONDecodeError:
                log_test(f"List Projects {role}", "FAIL", "Invalid JSON response from project listing")
        else:
            log_test(f"List Projects {role}", "FAIL", f"Project listing failed for {role}: {response.status_code}")
    
    # Test project status update
    if created_project_id:
        for role in USER_TOKENS:
            headers = {"Authorization": USER_TOKENS[role]}
            response = make_request("PUT", f"/projects/{created_project_id}/status?status=in_progress", headers=headers)
            
            if response is None:
                log_test(f"Update Project Status {role}", "ERROR", "Network error during project status update")
                continue
                
            if role in ["project_manager", "implementation_engineer"]:
                if response.status_code == 200:
                    log_test(f"Update Project Status {role}", "PASS", f"{role} can update project status")
                else:
                    log_test(f"Update Project Status {role}", "FAIL", f"{role} denied project status update: {response.status_code}")
            else:
                if response.status_code == 403:
                    log_test(f"Update Project Status {role}", "PASS", f"{role} correctly denied project status update access")
                else:
                    log_test(f"Update Project Status {role}", "FAIL", f"Unexpected response for {role}: {response.status_code}")

def test_file_upload_system():
    """Test file upload functionality with validation"""
    print("\n=== Testing File Upload System ===")
    
    # Skip if no users are logged in
    if not USER_TOKENS:
        log_test("File Upload System", "ERROR", "No authenticated users available for file upload testing")
        return
    
    # Create test files
    test_files = {
        "valid_pdf": ("test_document.pdf", b"PDF content", "application/pdf"),
        "valid_xlsx": ("test_spreadsheet.xlsx", b"Excel content", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        "valid_jpg": ("test_image.jpg", b"JPEG content", "image/jpeg"),
        "invalid_txt": ("test_file.txt", b"Text content", "text/plain")
    }
    
    project_id = None
    if "project_manager" in USER_DATA:
        # Try to get a project ID from previous tests or create one
        headers = {"Authorization": USER_TOKENS["project_manager"]}
        response = make_request("GET", "/projects", headers=headers)
        if response and response.status_code == 200:
            try:
                projects = response.json()
                if projects:
                    project_id = projects[0].get("id")
            except json.JSONDecodeError:
                pass
    
    # Test file uploads for each role
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        
        # Test valid file upload
        for file_type, (filename, content, mime_type) in test_files.items():
            with tempfile.NamedTemporaryFile(suffix=Path(filename).suffix) as temp_file:
                temp_file.write(content)
                temp_file.flush()
                
                files = {"file": (filename, open(temp_file.name, "rb"), mime_type)}
                data = {}
                if project_id:
                    data["project_id"] = project_id
                
                response = make_request("POST", "/upload", headers=headers, files=files, json_data=data)
                
                if response is None:
                    log_test(f"Upload {file_type} {role}", "ERROR", "Network error during file upload")
                    continue
                
                if "valid" in file_type:
                    if response.status_code == 200:
                        log_test(f"Upload {file_type} {role}", "PASS", f"{role} successfully uploaded {file_type}")
                    else:
                        log_test(f"Upload {file_type} {role}", "FAIL", f"Valid file upload failed for {role}: {response.status_code}")
                else:
                    if response.status_code == 400:
                        log_test(f"Upload {file_type} {role}", "PASS", f"Invalid file correctly rejected for {role}")
                    else:
                        log_test(f"Upload {file_type} {role}", "FAIL", f"Invalid file not rejected for {role}: {response.status_code}")

def test_dashboard_statistics():
    """Test dashboard statistics API for different roles"""
    print("\n=== Testing Dashboard Statistics ===")
    
    # Skip if no users are logged in
    if not USER_TOKENS:
        log_test("Dashboard Statistics", "ERROR", "No authenticated users available for dashboard testing")
        return
    
    for role in USER_TOKENS:
        headers = {"Authorization": USER_TOKENS[role]}
        response = make_request("GET", "/dashboard/stats", headers=headers)
        
        if response is None:
            log_test(f"Dashboard Stats {role}", "ERROR", "Network error during dashboard stats")
            continue
            
        if response.status_code == 200:
            try:
                stats = response.json()
                expected_fields = ["total_projects", "status_breakdown", "role"]
                
                if role == "client":
                    # Client should only see their own project stats
                    if all(field in stats for field in expected_fields):
                        log_test(f"Dashboard Stats {role}", "PASS", "Client dashboard stats working correctly", 
                                {"total_projects": stats.get("total_projects")})
                    else:
                        log_test(f"Dashboard Stats {role}", "FAIL", f"Missing fields in client dashboard: {list(stats.keys())}")
                else:
                    # Manager/Engineer should see additional fields
                    expected_fields.extend(["total_users", "total_modules"])
                    if all(field in stats for field in expected_fields):
                        log_test(f"Dashboard Stats {role}", "PASS", f"{role} dashboard stats working correctly", 
                                {"total_projects": stats.get("total_projects"), 
                                 "total_users": stats.get("total_users")})
                    else:
                        log_test(f"Dashboard Stats {role}", "FAIL", f"Missing fields in {role} dashboard: {list(stats.keys())}")
                        
            except json.JSONDecodeError:
                log_test(f"Dashboard Stats {role}", "FAIL", "Invalid JSON response from dashboard stats")
        else:
            log_test(f"Dashboard Stats {role}", "FAIL", f"Dashboard stats failed for {role}: {response.status_code}")

def print_test_summary():
    """Print comprehensive test summary"""
    print("\n" + "="*80)
    print("COMPREHENSIVE BACKEND TEST SUMMARY")
    print("="*80)
    
    total_tests = len(TEST_RESULTS)
    passed_tests = len([r for r in TEST_RESULTS if r.status == "PASS"])
    failed_tests = len([r for r in TEST_RESULTS if r.status == "FAIL"])
    error_tests = len([r for r in TEST_RESULTS if r.status == "ERROR"])
    
    print(f"Total Tests: {total_tests}")
    print(f"✅ Passed: {passed_tests}")
    print(f"❌ Failed: {failed_tests}")
    print(f"⚠️  Errors: {error_tests}")
    print(f"Success Rate: {(passed_tests/total_tests)*100:.1f}%")
    
    if failed_tests > 0 or error_tests > 0:
        print("\n🔍 DETAILED FAILURE ANALYSIS:")
        print("-" * 50)
        for result in TEST_RESULTS:
            if result.status in ["FAIL", "ERROR"]:
                print(f"❌ {result.test_name}: {result.message}")
                if result.details:
                    print(f"   Details: {result.details}")
    
    print("\n📊 TEST BREAKDOWN BY CATEGORY:")
    print("-" * 50)
    categories = {}
    for result in TEST_RESULTS:
        category = result.test_name.split()[0]
        if category not in categories:
            categories[category] = {"PASS": 0, "FAIL": 0, "ERROR": 0}
        categories[category][result.status] += 1
    
    for category, counts in categories.items():
        total = sum(counts.values())
        passed = counts["PASS"]
        print(f"{category}: {passed}/{total} passed ({(passed/total)*100:.1f}%)")

def main():
    """Run all backend tests"""
    print("🚀 Starting Comprehensive Backend Testing")
    print(f"🌐 Testing API at: {BASE_URL}")
    print("="*80)
    
    # Run all test suites
    test_user_registration()
    test_user_login()
    test_jwt_token_validation()
    test_role_based_access_control()
    test_module_management()
    test_project_management()
    test_file_upload_system()
    test_dashboard_statistics()
    
    # Print comprehensive summary
    print_test_summary()
    
    return TEST_RESULTS

if __name__ == "__main__":
    results = main()