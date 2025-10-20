#!/usr/bin/env python3
"""
Phase 1 Client Enhancement Features Testing
Focused testing for the new backend endpoints and functionality
"""

import requests
import json
import tempfile
from pathlib import Path

# Configuration
BASE_URL = "https://modtrack.preview.emergentagent.com/api"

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
        print(f"Network error: {e}")
        return None

def test_phase1_features():
    """Test Phase 1 Client Enhancement Features"""
    print("🎯 PHASE 1 CLIENT ENHANCEMENT FEATURES TESTING")
    print("="*80)
    
    # Step 1: Login as testmanager123 (Project Manager)
    print("\n1. Testing Project Manager Login (testmanager123)")
    login_data = {"username": "testmanager123", "password": "test123"}
    response = make_request("POST", "/auth/login", json_data=login_data)
    
    if not response or response.status_code != 200:
        print("❌ Failed to login as testmanager123")
        return
    
    pm_token = f"Bearer {response.json()['access_token']}"
    pm_user = response.json()['user']
    print(f"✅ Successfully logged in as {pm_user['username']} (role: {pm_user['role']})")
    
    # Step 2: Create or get implementation engineer and client users
    print("\n2. Setting up test users")
    pm_headers = {"Authorization": pm_token}
    
    # Create implementation engineer if doesn't exist
    eng_user_data = {
        "username": "testeng2024",
        "email": "testeng2024@test.com",
        "full_name": "Test Implementation Engineer",
        "password": "test123",
        "role": "implementation_engineer"
    }
    
    # Try to create engineer user
    response = make_request("POST", "/users", headers=pm_headers, json_data=eng_user_data)
    if response and response.status_code in [200, 201]:
        print("✅ Created implementation engineer user")
        eng_user = response.json()
    else:
        # User might already exist, try to get from users list
        response = make_request("GET", "/users", headers=pm_headers)
        if response and response.status_code == 200:
            users = response.json()
            eng_user = next((u for u in users if u['username'] == 'testeng2024'), None)
            if eng_user:
                print("✅ Found existing implementation engineer user")
            else:
                print("❌ Could not find or create implementation engineer")
                return
        else:
            print("❌ Could not access users list")
            return
    
    # Create client user
    client_user_data = {
        "username": "testclient2024",
        "email": "testclient2024@test.com",
        "full_name": "Test Client Corporation",
        "password": "test123",
        "role": "client"
    }
    
    response = make_request("POST", "/users", headers=pm_headers, json_data=client_user_data)
    if response and response.status_code in [200, 201]:
        print("✅ Created client user")
        client_user = response.json()
    else:
        # User might already exist
        response = make_request("GET", "/users", headers=pm_headers)
        if response and response.status_code == 200:
            users = response.json()
            client_user = next((u for u in users if u['username'] == 'testclient2024'), None)
            if client_user:
                print("✅ Found existing client user")
            else:
                print("❌ Could not find or create client")
                return
        else:
            print("❌ Could not access users list")
            return
    
    # Step 3: Login as implementation engineer (or reset password if needed)
    print("\n3. Testing Implementation Engineer Login")
    eng_login = {"username": "testeng2024", "password": "test123"}
    response = make_request("POST", "/auth/login", json_data=eng_login)
    
    if not response or response.status_code != 200:
        print("⚠️ Login failed, trying to reset password for implementation engineer")
        # Reset password
        password_data = {"new_password": "test123"}
        response = make_request("POST", f"/users/{eng_user['id']}/change-password", 
                              headers=pm_headers, json_data=password_data)
        if response and response.status_code == 200:
            print("✅ Password reset successful, trying login again")
            response = make_request("POST", "/auth/login", json_data=eng_login)
            if response and response.status_code == 200:
                eng_token = f"Bearer {response.json()['access_token']}"
                print("✅ Successfully logged in as implementation engineer")
            else:
                print("❌ Still failed to login as implementation engineer")
                return
        else:
            print("❌ Failed to reset password for implementation engineer")
            return
    else:
        eng_token = f"Bearer {response.json()['access_token']}"
        print("✅ Successfully logged in as implementation engineer")
    
    # Step 4: Login as client (or reset password if needed)
    print("\n4. Testing Client Login")
    client_login = {"username": "testclient2024", "password": "test123"}
    response = make_request("POST", "/auth/login", json_data=client_login)
    
    if not response or response.status_code != 200:
        print("⚠️ Login failed, trying to reset password for client")
        # Reset password
        password_data = {"new_password": "test123"}
        response = make_request("POST", f"/users/{client_user['id']}/change-password", 
                              headers=pm_headers, json_data=password_data)
        if response and response.status_code == 200:
            print("✅ Password reset successful, trying login again")
            response = make_request("POST", "/auth/login", json_data=client_login)
            if response and response.status_code == 200:
                client_token = f"Bearer {response.json()['access_token']}"
                print("✅ Successfully logged in as client")
            else:
                print("❌ Still failed to login as client")
                return
        else:
            print("❌ Failed to reset password for client")
            return
    else:
        client_token = f"Bearer {response.json()['access_token']}"
        print("✅ Successfully logged in as client")
    
    # Step 5: Create a module with sub-modules
    print("\n5. Creating Module with Sub-modules")
    module_data = {
        "name": "Phase 1 Test Module",
        "description": "Module for testing Phase 1 client enhancement features",
        "sub_modules": [
            {
                "name": "Database Integration",
                "description": "Integrate with database systems",
                "status": "yet_to_start"
            },
            {
                "name": "API Development", 
                "description": "Develop REST API endpoints",
                "status": "yet_to_start"
            }
        ]
    }
    
    response = make_request("POST", "/modules", headers=pm_headers, json_data=module_data)
    if not response or response.status_code not in [200, 201]:
        print("❌ Failed to create module")
        return
    
    module = response.json()
    module_id = module['id']
    sub_modules = module['sub_modules']
    print(f"✅ Created module with {len(sub_modules)} sub-modules")
    
    # Step 6: Create a project and assign module to client
    print("\n6. Creating Project and Assigning Module")
    project_data = {
        "name": "Phase 1 Test Project",
        "description": "Project for testing Phase 1 features",
        "client_id": client_user['id'],
        "modules": [module_id],
        "assigned_engineers": [eng_user['id']]
    }
    
    response = make_request("POST", "/projects", headers=pm_headers, json_data=project_data)
    if not response or response.status_code not in [200, 201]:
        print(f"❌ Failed to create project: {response.status_code if response else 'Network error'}")
        if response:
            print(f"Response: {response.text}")
        return
    
    project = response.json()
    print("✅ Created project and assigned module to client")
    
    # Step 7: Implementation Engineer Updates Sub-module Status
    print("\n7. Testing Implementation Engineer Sub-module Status Update")
    eng_headers = {"Authorization": eng_token}
    
    sub_module_id = sub_modules[0]['id']
    status_update = {
        "status": "completed",
        "remarks": "Database integration completed successfully with all tests passing"
    }
    
    response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id}/status", 
                          headers=eng_headers, json_data=status_update)
    
    if response and response.status_code == 200:
        print("✅ Implementation engineer successfully updated sub-module status to completed")
    else:
        print(f"❌ Failed to update sub-module status: {response.status_code if response else 'Network error'}")
        if response:
            print(f"Response: {response.text}")
    
    # Step 8: Test Client Verification
    print("\n8. Testing Client Module Verification")
    client_headers = {"Authorization": client_token}
    
    # Test verification with "verified" status
    verification_data = {
        "verification_status": "verified",
        "verification_remarks": "Sub-module completed successfully and meets all requirements"
    }
    
    response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id}/verify", 
                          headers=client_headers, json_data=verification_data)
    
    if response and response.status_code == 200:
        print("✅ Client successfully verified sub-module")
    else:
        print(f"❌ Client verification failed: {response.status_code if response else 'Network error'}")
        if response:
            print(f"Response: {response.text}")
    
    # Test verification with "rejected" status on second sub-module
    if len(sub_modules) > 1:
        sub_module_id_2 = sub_modules[1]['id']
        
        # First update second sub-module to completed
        status_update_2 = {
            "status": "completed",
            "remarks": "API development completed"
        }
        
        response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id_2}/status", 
                              headers=eng_headers, json_data=status_update_2)
        
        if response and response.status_code == 200:
            # Now test rejection
            rejection_data = {
                "verification_status": "rejected",
                "verification_remarks": "API endpoints need additional security validation before approval"
            }
            
            response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id_2}/verify", 
                                  headers=client_headers, json_data=rejection_data)
            
            if response and response.status_code == 200:
                print("✅ Client successfully rejected sub-module with remarks")
            else:
                print(f"❌ Client rejection failed: {response.status_code if response else 'Network error'}")
    
    # Step 9: Test Comments System
    print("\n9. Testing Sub-module Comments System")
    
    # Test adding comments from different users
    users_to_test = [
        ("Project Manager", pm_headers, "Project manager comment: Please ensure all documentation is updated"),
        ("Implementation Engineer", eng_headers, "Engineer comment: Implementation completed, ready for testing"),
        ("Client", client_headers, "Client comment: Looks good, please proceed with deployment")
    ]
    
    for user_type, headers, comment_text in users_to_test:
        comment_data = {"text": comment_text}
        
        response = make_request("POST", f"/modules/{module_id}/sub-modules/{sub_module_id}/comments", 
                              headers=headers, json_data=comment_data)
        
        if response and response.status_code == 200:
            print(f"✅ {user_type} successfully added comment")
        else:
            print(f"❌ {user_type} failed to add comment: {response.status_code if response else 'Network error'}")
    
    # Step 10: Test File Upload with Module ID
    print("\n10. Testing File Upload with Module ID")
    
    # Upload file with module_id parameter
    with tempfile.NamedTemporaryFile(suffix=".pdf") as temp_file:
        temp_file.write(b"Test PDF content for module file testing - Phase 1 enhancement")
        temp_file.flush()
        
        files = {"file": ("phase1_test_document.pdf", open(temp_file.name, "rb"), "application/pdf")}
        data = {"module_id": module_id}
        
        response = make_request("POST", "/upload", headers=client_headers, files=files, json_data=data)
        
        if response and response.status_code == 200:
            print("✅ Successfully uploaded file with module_id parameter")
        else:
            print(f"❌ File upload failed: {response.status_code if response else 'Network error'}")
            if response:
                print(f"Response: {response.text}")
    
    # Step 11: Test Module File Retrieval
    print("\n11. Testing Module File Retrieval")
    
    response = make_request("GET", f"/files/module/{module_id}", headers=client_headers)
    
    if response and response.status_code == 200:
        files = response.json()
        print(f"✅ Successfully retrieved module files (count: {len(files)})")
        
        # Test with other roles
        for role, headers in [("Project Manager", pm_headers), ("Implementation Engineer", eng_headers)]:
            response = make_request("GET", f"/files/module/{module_id}", headers=headers)
            if response and response.status_code == 200:
                files = response.json()
                print(f"✅ {role} can access module files (count: {len(files)})")
            else:
                print(f"❌ {role} cannot access module files")
    else:
        print(f"❌ Module file retrieval failed: {response.status_code if response else 'Network error'}")
    
    # Step 12: Test Access Control for Verification
    print("\n12. Testing Verification Access Control")
    
    # Test that non-clients cannot verify
    for role, headers in [("Project Manager", pm_headers), ("Implementation Engineer", eng_headers)]:
        verification_data = {
            "verification_status": "verified",
            "verification_remarks": "Test verification from non-client"
        }
        
        response = make_request("PUT", f"/modules/{module_id}/sub-modules/{sub_module_id}/verify", 
                              headers=headers, json_data=verification_data)
        
        if response and response.status_code == 403:
            print(f"✅ {role} correctly denied verification access (403)")
        else:
            print(f"❌ {role} should not be able to verify: {response.status_code if response else 'Network error'}")
    
    print("\n" + "="*80)
    print("🎉 PHASE 1 CLIENT ENHANCEMENT FEATURES TESTING COMPLETED")
    print("="*80)

if __name__ == "__main__":
    test_phase1_features()