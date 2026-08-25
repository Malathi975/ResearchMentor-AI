import sys
from fastapi import HTTPException
from app.main import seed_initial_data
from app.config import settings
from app.database import SessionLocal
from app import schemas, models
from app.routers import auth_routes, admin_routes
from app.auth import get_current_user, get_current_admin

def test_admin_authentication_suite():
    print("==================================================")
    print("RUNNING ADMIN AUTH & RBAC SECURITY TEST SUITE")
    print("==================================================")
    
    # 1. Ensure seed data
    seed_initial_data()
    db = SessionLocal()

    admin_email = "malathimalu@admin.com"
    admin_password = "saranvijay8590"
    
    # Test 1: Admin Login with valid credentials
    print("\n[TEST 1] Testing Admin Login with valid project owner credentials...")
    login_in = schemas.UserLogin(identifier=admin_email, password=admin_password)
    res = auth_routes.admin_login(login_in, db=db)
    admin_token = res.get("access_token")
    user_info = res.get("user")
    assert admin_token is not None, "Missing access_token in response"
    assert user_info is not None, "Missing user object in response"
    assert user_info.is_admin is True, "User is_admin is not True"
    assert user_info.role.lower() == "admin", f"Role is not admin: {user_info.role}"
    print(f" -> PASSED: Admin authenticated successfully. Token received. Role: {user_info.role}")

    # Test 2: Admin Login with incorrect password
    print("\n[TEST 2] Testing Admin Login with incorrect password...")
    try:
        auth_routes.admin_login(schemas.UserLogin(identifier=admin_email, password="wrongpassword123!"), db=db)
        assert False, "Should have raised HTTPException"
    except HTTPException as e:
        assert e.status_code == 401
        assert e.detail == "Invalid admin credentials"
        print(" -> PASSED: Rejected with generic 'Invalid admin credentials' message (401).")

    # Test 3: Admin Login with non-admin email
    print("\n[TEST 3] Testing Admin Login with non-existent or normal user email...")
    try:
        auth_routes.admin_login(schemas.UserLogin(identifier="attacker@random.com", password="saranvijay8590"), db=db)
        assert False, "Should have raised HTTPException"
    except HTTPException as e:
        assert e.status_code == 401
        assert e.detail == "Invalid admin credentials"
        print(" -> PASSED: Rejected with generic 'Invalid admin credentials' message (401).")

    # Test 4: Admin Login with empty credentials
    print("\n[TEST 4] Testing Admin Login with empty credentials...")
    try:
        auth_routes.admin_login(schemas.UserLogin(identifier="", password=""), db=db)
        assert False, "Should have raised HTTPException"
    except HTTPException as e:
        assert e.status_code == 400
        print(f" -> PASSED: Rejected empty credentials with {e.status_code} ({e.detail}).")

    # Test 5: Normal User Login (Researcher)
    print("\n[TEST 5] Testing Normal Researcher Login...")
    res_user = auth_routes.login(schemas.UserLogin(identifier="researcher@university.edu", password="researcher123"), db=db)
    user_token = res_user.get("access_token")
    researcher_user = res_user.get("user")
    assert researcher_user is not None, "Missing researcher_user in response"
    assert researcher_user.is_admin is False
    print(" -> PASSED: Researcher authenticated with is_admin=False.")

    # Test 6: Normal User trying to access Admin Privileges
    print("\n[TEST 6] Testing RBAC: Normal User attempting to get_current_admin...")
    try:
        get_current_admin(current_user=researcher_user)
        assert False, "Should have raised 403 Forbidden"
    except HTTPException as e:
        assert e.status_code == 403
        print(f" -> PASSED: Normal user blocked with 403 Forbidden: {e.detail}")

    # Test 7: Admin User accessing all Admin Endpoints
    print("\n[TEST 7] Testing Admin User accessing all admin endpoints...")
    admin_user = get_current_admin(current_user=user_info)
    assert admin_user is not None, "Missing admin_user"
    assert admin_user.id == user_info.id
    
    stats_res = admin_routes.get_admin_stats(db=db, admin=admin_user)
    assert stats_res["total_users"] > 0
    print(f" -> Stats OK: Total Users = {stats_res['total_users']}, Papers = {stats_res['total_papers']}")
    
    users_res = admin_routes.get_all_users(db=db, admin=admin_user)
    assert len(users_res) > 0
    print(f" -> Users OK: Count = {len(users_res)}")
    
    papers_res = admin_routes.get_all_papers(db=db, admin=admin_user)
    print(f" -> Papers OK: Count = {len(papers_res)}")
    
    queries_res = admin_routes.get_all_queries(db=db, admin=admin_user)
    print(f" -> Queries OK: Count = {len(queries_res)}")
    
    config_res = admin_routes.get_system_config(admin=admin_user)
    assert config_res["project_name"] == settings.PROJECT_NAME
    print(f" -> Config OK: Project = {config_res['project_name']}")

    # Test 8: Regular user trying /api/auth/admin/login
    print("\n[TEST 8] Testing Researcher trying to authenticate on admin endpoint...")
    try:
        auth_routes.admin_login(schemas.UserLogin(identifier="researcher@university.edu", password="researcher123"), db=db)
        assert False, "Should have raised 401"
    except HTTPException as e:
        assert e.status_code == 401
        assert e.detail == "Invalid admin credentials"
        print(" -> PASSED: Non-admin rejected from admin endpoint with 401.")

    print("\n==================================================")
    print("ALL 8 BACKEND SECURITY & RBAC TESTS PASSED!")
    print("==================================================")

if __name__ == "__main__":
    test_admin_authentication_suite()

