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
BASE_URL = "https://modtrack.preview.emergentagent.com/api"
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

def test_specific_user_authentication():
    """Test authentication with specific users mentioned in review request"""
    print("\n=== Testing Specific User Authentication ===")
    
    # Test users from review request
    specific_users = {
        "testmanager123": {"username": "testmanager123", "password": "test123", "role": "project_manager"},
        "testeng2024": {"username": "testeng2024", "password": "test123", "role": "implementation_engineer"},
        "testclient2024": {"username": "testclient2024", "password": "test123", "role": "client"}
    }
    
    global USER_TOKENS, USER_DATA
    
    for username, credentials in specific_users.items():
        # Try to login with existing user
        response = make_request("POST", "/auth/login", json_data=credentials)
        
        if response is None:
            log_test(f"Login {username}", "ERROR", "Network error during login")
            continue
            
        if response.status_code == 200:
            try:
                login_response = response.json()
                token = login_response.get("access_token")
                user_info = login_response.get("user")
                
                if token and user_info:
                    USER_TOKENS[credentials["role"]] = f"Bearer {token}"
                    USER_DATA[credentials["role"]] = user_info
                    log_test(f"Login {username}", "PASS", f"Successfully logged in {username}", 
                            {"user_role": user_info.get("role")})
                else:
                    log_test(f"Login {username}", "FAIL", "Missing token or user info in response")
            except json.JSONDecodeError:
                log_test(f"Login {username}", "FAIL", "Invalid JSON response from login")
        elif response.status_code == 401:
            # User doesn't exist, try to create them
            user_data = {
                "username": credentials["username"],
                "email": f"{credentials['username']}@test.com",
                "full_name": f"Test {credentials['role'].replace('_', ' ').title()}",
                "password": credentials["password"],
                "role": credentials["role"]
            }
            
            reg_response = make_request("POST", "/auth/register", json_data=user_data)
            if reg_response and reg_response.status_code in [200, 201]:
                # Now try login again
                login_response = make_request("POST", "/auth/login", json_data=credentials)
                if login_response and login_response.status_code == 200:
                    try:
                        login_data = login_response.json()
                        token = login_data.get("access_token")
                        user_info = login_data.get("user")
                        
                        if token and user_info:
                            USER_TOKENS[credentials["role"]] = f"Bearer {token}"
                            USER_DATA[credentials["role"]] = user_info
                            log_test(f"Create & Login {username}", "PASS", f"Created and logged in {username}")
                        else:
                            log_test(f"Create & Login {username}", "FAIL", "Missing token after creation")
                    except json.JSONDecodeError:
                        log_test(f"Create & Login {username}", "FAIL", "Invalid JSON after creation")
                else:
                    log_test(f"Create & Login {username}", "FAIL", "Login failed after user creation")
            else:
                log_test(f"Create & Login {username}", "FAIL", f"User creation failed: {reg_response.status_code if reg_response else 'Network error'}")
        else:
            log_test(f"Login {username}", "FAIL", f"Login failed with status {response.status_code}")

def test_module_verification_system():
    """Test client verification of completed sub-modules"""
    print("\n=== Testing Module Verification System ===")
    
    if "project_manager" not in USER_TOKENS or "client" not in USER_TOKENS:
        log_test("Module Verification Setup", "ERROR", "Required users not available")
        return
    
    # First, create a module with sub-modules as project manager
    pm_headers = {"Authorization": USER_TOKENS["project_manager"]}
    module_data = {
        "name": "Client Verification Test Module",
        "description": "Module for testing client verification functionality",
        "sub_modules": [
            {
                "name": "Database Setup",
                "description": "Set up database schema and connections",
                "status": "completed"
            },
            {
                "name": "API Development",
                "description": "Develop REST API endpoints",
                "status": "completed"
            }
        ]
    }
    
    response = make_request("POST", "/modules", headers=pm_headers, json_data=module_data)
    if response is None or response.status_code not in [200, 201]:
        log_test("Module Creation for Verification", "ERROR", "Failed to create test module")
        return
    
    try:
        module_info = response.json()
        module_id = module_info.get("id")
        sub_modules = module_info.get("sub_modules", [])
        
        if not module_id or not sub_modules:
            log_test("Module Creation for Verification", "ERROR", "Invalid module data returned")
            return
            
        log_test("Module Creation for Verification", "PASS", "Test module created successfully")
        
        # Create a project and assign the module to it
        client_id = USER_DATA.get("client", {}).get("id")
        if not client_id:
            log_test("Project Creation for Verification", "ERROR", "Client ID not available")
            return
            
        project_data = {
            "name": "Verification Test Project",
            "description": "Project for testing verification functionality",
            "client_id": client_id,
            "modules": [module_id],
            "assigned_engineers": []
        }
        
        response = make_request("POST", "/projects", headers=pm_headers, json_data=project_data)
        if response is None or response.status_code not in [200, 201]:
            log_test("Project Creation for Verification", "ERROR", "Failed to create test project")
            return
            
        log_test("Project Creation for Verification", "PASS", "Test project created and module assigned")
        
        # Now test verification as client
        client_headers = {"Authorization": USER_TOKENS["client"]}
        
        for sub_module in sub_modules:
            sub_module_id = sub_module.get("id")
            if not sub_module_id:
                continue
                
            # Test verification with "verified" status
            verification_data = {
                "verification_status": "verified",
                "verification_remarks": "Sub-module completed successfully and meets all requirements"
            }
            
            response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id}/verify", 
                                  headers=client_headers, json_data=verification_data)
            
            if response is None:
                log_test(f"Verify Sub-module {sub_module.get('name')}", "ERROR", "Network error during verification")
                continue
                
            if response.status_code == 200:
                log_test(f"Verify Sub-module {sub_module.get('name')}", "PASS", "Client successfully verified sub-module")
            else:
                log_test(f"Verify Sub-module {sub_module.get('name')}", "FAIL", 
                        f"Verification failed with status {response.status_code}: {response.text}")
        
        # Test verification access control - other roles should not be able to verify
        for role in ["project_manager", "implementation_engineer"]:
            if role in USER_TOKENS:
                headers = {"Authorization": USER_TOKENS[role]}
                verification_data = {
                    "verification_status": "verified",
                    "verification_remarks": "Test verification"
                }
                
                response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_modules[0].get('id')}/verify", 
                                      headers=headers, json_data=verification_data)
                
                if response is None:
                    log_test(f"Verify Access Control {role}", "ERROR", "Network error during access control test")
                    continue
                    
                if response.status_code == 403:
                    log_test(f"Verify Access Control {role}", "PASS", f"{role} correctly denied verification access")
                else:
                    log_test(f"Verify Access Control {role}", "FAIL", 
                            f"{role} should not be able to verify: {response.status_code}")
                    
    except json.JSONDecodeError:
        log_test("Module Verification System", "FAIL", "Invalid JSON response during verification testing")

def test_sub_module_comments():
    """Test adding comments to sub-modules"""
    print("\n=== Testing Sub-Module Comments System ===")
    
    if not USER_TOKENS:
        log_test("Sub-Module Comments", "ERROR", "No authenticated users available")
        return
    
    # Get a module with sub-modules
    pm_headers = {"Authorization": USER_TOKENS.get("project_manager", list(USER_TOKENS.values())[0])}
    response = make_request("GET", "/modules", headers=pm_headers)
    
    if response is None or response.status_code != 200:
        log_test("Get Modules for Comments", "ERROR", "Failed to get modules for comment testing")
        return
    
    try:
        modules = response.json()
        if not modules:
            log_test("Get Modules for Comments", "ERROR", "No modules available for comment testing")
            return
            
        # Find a module with sub-modules
        test_module = None
        test_sub_module = None
        
        for module in modules:
            sub_modules = module.get("sub_modules", [])
            if sub_modules:
                test_module = module
                test_sub_module = sub_modules[0]
                break
        
        if not test_module or not test_sub_module:
            log_test("Find Module for Comments", "ERROR", "No module with sub-modules found")
            return
            
        module_id = test_module.get("id")
        sub_module_id = test_sub_module.get("id")
        
        # Test adding comments from different roles
        for role in USER_TOKENS:
            headers = {"Authorization": USER_TOKENS[role]}
            comment_data = {
                "text": f"This is a test comment from {role} user. The sub-module looks good and is progressing well."
            }
            
            response = make_request("POST", f"/modules/{module_id}/sub-modules/{sub_module_id}/comments", 
                                  headers=headers, json_data=comment_data)
            
            if response is None:
                log_test(f"Add Comment {role}", "ERROR", "Network error during comment addition")
                continue
                
            if response.status_code == 200:
                try:
                    comment_response = response.json()
                    if comment_response.get("text") == comment_data["text"]:
                        log_test(f"Add Comment {role}", "PASS", f"{role} successfully added comment")
                    else:
                        log_test(f"Add Comment {role}", "FAIL", "Comment text mismatch in response")
                except json.JSONDecodeError:
                    log_test(f"Add Comment {role}", "FAIL", "Invalid JSON response from comment addition")
            else:
                log_test(f"Add Comment {role}", "FAIL", 
                        f"Comment addition failed for {role}: {response.status_code}")
                        
    except json.JSONDecodeError:
        log_test("Sub-Module Comments", "FAIL", "Invalid JSON response during comment testing")

def test_module_file_retrieval():
    """Test retrieving files uploaded for specific modules"""
    print("\n=== Testing Module File Retrieval ===")
    
    if not USER_TOKENS:
        log_test("Module File Retrieval", "ERROR", "No authenticated users available")
        return
    
    # Get a module ID for testing
    headers = {"Authorization": list(USER_TOKENS.values())[0]}
    response = make_request("GET", "/modules", headers=headers)
    
    if response is None or response.status_code != 200:
        log_test("Get Modules for File Test", "ERROR", "Failed to get modules for file testing")
        return
    
    try:
        modules = response.json()
        if not modules:
            log_test("Get Modules for File Test", "ERROR", "No modules available for file testing")
            return
            
        test_module_id = modules[0].get("id")
        
        # First, upload a file with module_id
        with tempfile.NamedTemporaryFile(suffix=".pdf") as temp_file:
            temp_file.write(b"Test PDF content for module file testing")
            temp_file.flush()
            
            files = {"file": ("module_test.pdf", open(temp_file.name, "rb"), "application/pdf")}
            data = {"module_id": test_module_id}
            
            response = make_request("POST", "/upload", headers=headers, files=files, json_data=data)
            
            if response is None or response.status_code != 200:
                log_test("Upload File for Module", "ERROR", "Failed to upload test file for module")
                return
                
            log_test("Upload File for Module", "PASS", "Successfully uploaded file with module_id")
        
        # Now test retrieving files for the module
        for role in USER_TOKENS:
            role_headers = {"Authorization": USER_TOKENS[role]}
            response = make_request("GET", f"/files/module/{test_module_id}", headers=role_headers)
            
            if response is None:
                log_test(f"Get Module Files {role}", "ERROR", "Network error during file retrieval")
                continue
                
            if response.status_code == 200:
                try:
                    files = response.json()
                    if isinstance(files, list):
                        log_test(f"Get Module Files {role}", "PASS", 
                                f"{role} successfully retrieved module files", 
                                {"file_count": len(files)})
                    else:
                        log_test(f"Get Module Files {role}", "FAIL", "Invalid response format for module files")
                except json.JSONDecodeError:
                    log_test(f"Get Module Files {role}", "FAIL", "Invalid JSON response from file retrieval")
            else:
                log_test(f"Get Module Files {role}", "FAIL", 
                        f"File retrieval failed for {role}: {response.status_code}")
                        
    except json.JSONDecodeError:
        log_test("Module File Retrieval", "FAIL", "Invalid JSON response during file retrieval testing")

def test_implementation_engineer_workflow():
    """Test implementation engineer updating sub-module status to completed"""
    print("\n=== Testing Implementation Engineer Workflow ===")
    
    if "implementation_engineer" not in USER_TOKENS:
        log_test("Implementation Engineer Workflow", "ERROR", "Implementation engineer not available")
        return
    
    # Get modules to find sub-modules to update
    eng_headers = {"Authorization": USER_TOKENS["implementation_engineer"]}
    response = make_request("GET", "/modules", headers=eng_headers)
    
    if response is None or response.status_code != 200:
        log_test("Get Modules for Engineer", "ERROR", "Failed to get modules for engineer testing")
        return
    
    try:
        modules = response.json()
        if not modules:
            log_test("Get Modules for Engineer", "ERROR", "No modules available for engineer testing")
            return
            
        # Find a module with sub-modules
        test_module = None
        test_sub_module = None
        
        for module in modules:
            sub_modules = module.get("sub_modules", [])
            for sub_module in sub_modules:
                if sub_module.get("status") != "completed":
                    test_module = module
                    test_sub_module = sub_module
                    break
            if test_module:
                break
        
        if not test_module or not test_sub_module:
            log_test("Find Sub-module for Engineer", "ERROR", "No incomplete sub-modules found for testing")
            return
            
        module_id = test_module.get("id")
        sub_module_id = test_sub_module.get("id")
        
        # Update sub-module status to completed
        status_update = {
            "status": "completed",
            "remarks": "Implementation completed successfully. All requirements have been met and tested."
        }
        
        response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id}/status", 
                              headers=eng_headers, json_data=status_update)
        
        if response is None:
            log_test("Update Sub-module Status", "ERROR", "Network error during status update")
            return
            
        if response.status_code == 200:
            log_test("Update Sub-module Status", "PASS", "Implementation engineer successfully updated sub-module status")
        else:
            log_test("Update Sub-module Status", "FAIL", 
                    f"Status update failed: {response.status_code}")
                    
    except json.JSONDecodeError:
        log_test("Implementation Engineer Workflow", "FAIL", "Invalid JSON response during engineer workflow testing")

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
    """Run all backend tests including Phase 1 Client Enhancement Features"""
    print("🚀 Starting Comprehensive Backend Testing - Phase 1 Client Enhancement Features")
    print(f"🌐 Testing API at: {BASE_URL}")
    print("="*80)
    
    # Run core test suites first
    test_user_registration()
    test_user_login()
    
    # Test specific users from review request
    test_specific_user_authentication()
    
    test_jwt_token_validation()
    test_role_based_access_control()
    test_module_management()
    test_project_management()
    test_file_upload_system()
    test_dashboard_statistics()
    
    # Run Phase 1 enhancement tests
    print("\n" + "="*80)
    print("🎯 PHASE 1 CLIENT ENHANCEMENT FEATURES TESTING")
    print("="*80)
    
    test_implementation_engineer_workflow()
    test_module_verification_system()
    test_sub_module_comments()
    test_module_file_retrieval()
    
    # Print comprehensive summary
    print_test_summary()
    
    return TEST_RESULTS

if __name__ == "__main__":
    results = main()