import requests
import json

BASE_URL = "http://127.0.0.1:8080/api"

def run_tests():
    print("==================================================")
    print(" Testing ResearchMentor AI 2.0 Live Authentication")
    print("==================================================")
    session = requests.Session()

    # 1. Test Google OAuth Start (GET /auth/google)
    # When not configured in .env, should redirect to /login?error=not_configured
    res = session.get(f"{BASE_URL}/auth/google", allow_redirects=False)
    assert res.status_code in [302, 307], f"Expected redirect, got {res.status_code}"
    loc = res.headers.get("Location", "")
    print(f"[TEST 1] GET /auth/google redirect target: {loc}")
    assert "error=not_configured" in loc, "Should redirect with error=not_configured when credentials missing"
    print("[PASS] Test 1: Google OAuth initiation handled properly.")

    # 2. Test Google Callback Cancellation (GET /auth/google/callback?error=access_denied)
    res_cancel = session.get(f"{BASE_URL}/auth/google/callback?error=access_denied", allow_redirects=False)
    assert res_cancel.status_code in [302, 307]
    loc_cancel = res_cancel.headers.get("Location", "")
    print(f"[TEST 2] Google Cancel callback redirect: {loc_cancel}")
    assert "error=cancelled" in loc_cancel
    print("[PASS] Test 2: Google login cancellation handled without crashing.")

    # 3. Test Researcher Demo Login (POST /auth/demo/researcher)
    res_demo = session.post(f"{BASE_URL}/auth/demo/researcher")
    assert res_demo.status_code == 200, f"Researcher demo failed: {res_demo.text}"
    demo_data = res_demo.json()
    assert "access_token" in demo_data
    assert demo_data["user"]["email"] == "researcher@university.edu"
    assert demo_data["user"]["role"] == "Researcher"
    print(f"[TEST 3] Researcher Demo token issued for: {demo_data['user']['email']} (Role: {demo_data['user']['role']})")
    print("[PASS] Test 3: Researcher Demo login succeeded.")

    # 4. Test Admin Demo Login (POST /auth/demo/admin)
    res_admin = session.post(f"{BASE_URL}/auth/demo/admin")
    assert res_admin.status_code == 200, f"Admin demo failed: {res_admin.text}"
    admin_data = res_admin.json()
    assert "access_token" in admin_data
    assert admin_data["user"]["is_admin"] is True
    assert admin_data["user"]["role"] == "Admin"
    print(f"[TEST 4] Admin Demo token issued for: {admin_data['user']['email']} (Role: {admin_data['user']['role']})")
    print("[PASS] Test 4: Admin Demo login succeeded.")

    # 5. Test Standard University Credentials Login (POST /auth/login)
    res_login = session.post(f"{BASE_URL}/auth/login", json={
        "identifier": "researcher@university.edu",
        "password": "researcher123"
    })
    assert res_login.status_code == 200, f"Credentials login failed: {res_login.text}"
    login_data = res_login.json()
    assert "access_token" in login_data
    print(f"[TEST 5] University credentials login succeeded for {login_data['user']['email']}")
    print("[PASS] Test 5: University credentials login verified.")

    # 6. Test Token Authentication with /auth/me
    token = login_data["access_token"]
    res_me = session.get(f"{BASE_URL}/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 200
    me_data = res_me.json()
    assert me_data["email"] == "researcher@university.edu"
    print(f"[TEST 6] Authenticated session confirmed via /auth/me: {me_data['name']}")
    print("[PASS] Test 6: Bearer token session validation passed.")

    print("\nALL 6 LIVE AUTHENTICATION TESTS PASSED PERFECTLY!\n")

if __name__ == "__main__":
    run_tests()
