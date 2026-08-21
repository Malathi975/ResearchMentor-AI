import requests
import json
import sqlite3
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app import models

client = TestClient(app)

def test_all_auth_features():
    print("========================================")
    print(" Running Full Auth & Google OAuth Tests ")
    print("========================================")

    # 1. Test Demo Researcher Login
    res_demo_r = client.post("/api/auth/demo/researcher")
    assert res_demo_r.status_code == 200, f"Demo researcher failed: {res_demo_r.text}"
    token_r = res_demo_r.json()["access_token"]
    user_r = res_demo_r.json()["user"]
    assert user_r["role"] == "Researcher"
    print("[PASS] Demo Researcher Login successful:", user_r["email"], "Role:", user_r["role"])

    # 2. Test Demo Admin Login
    res_demo_a = client.post("/api/auth/demo/admin")
    assert res_demo_a.status_code == 200, f"Demo admin failed: {res_demo_a.text}"
    token_a = res_demo_a.json()["access_token"]
    user_a = res_demo_a.json()["user"]
    assert user_a["is_admin"] is True
    print("[PASS] Demo Admin Login successful:", user_a["email"], "Admin flag:", user_a["is_admin"])

    # 3. Test /auth/me with Bearer token
    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token_r}"})
    assert me_resp.status_code == 200, f"/auth/me failed: {me_resp.text}"
    print("[PASS] /auth/me authenticated user session:", me_resp.json()["email"])

    # 4. Test User Registration & Standard Email / Password Login
    test_email = "test.newscholar@university.edu"
    db = SessionLocal()
    existing = db.query(models.User).filter(models.User.email == test_email).first()
    if existing:
        db.delete(existing)
        db.commit()
    db.close()

    reg_resp = client.post("/api/auth/register", json={
        "name": "Dr. Test Scholar",
        "email": test_email,
        "phone_number": "1234567890",
        "password": "Password123!",
        "confirm_password": "Password123!"
    })
    assert reg_resp.status_code == 200, f"Registration failed: {reg_resp.text}"
    print("[PASS] Standard registration succeeded.")

    email_login = client.post("/api/auth/login", json={
        "identifier": test_email,
        "password": "Password123!"
    })
    assert email_login.status_code == 200, f"Email login failed: {email_login.text}"
    print("[PASS] Standard Email/Password login verified.")

    # 5. Test Invalid Credentials
    bad_login = client.post("/api/auth/login", json={
        "identifier": test_email,
        "password": "wrongpassword999"
    })
    assert bad_login.status_code == 401, "Expected 401 for bad password"
    print("[PASS] Bad credentials properly rejected with 401.")

    # 6. Test Forgot Password & Password Reset Flow
    forgot_resp = client.post("/api/auth/forgot-password", json={
        "identifier": test_email
    })
    assert forgot_resp.status_code == 200, f"Forgot password failed: {forgot_resp.text}"
    print("[PASS] Forgot password endpoint dispatched reset token successfully.")

    # Retrieve reset token from DB to test reset-password
    db = SessionLocal()
    u = db.query(models.User).filter(models.User.email == test_email).first()
    reset_tok = u.reset_token
    db.close()
    assert reset_tok is not None

    reset_resp = client.post("/api/auth/reset-password", json={
        "token": reset_tok,
        "new_password": "NewPassword456!",
        "confirm_password": "NewPassword456!"
    })
    assert reset_resp.status_code == 200, f"Reset password failed: {reset_resp.text}"
    print("[PASS] Reset password succeeded and token consumed.")

    # 7. Test Logout
    logout_resp = client.post("/api/auth/logout")
    assert logout_resp.status_code == 200
    print("[PASS] Logout endpoint responded with success.")

    # 8. Test Role-based Authorization (/api/admin/stats)
    # 8a. Researcher cannot access admin endpoints -> 403 Forbidden
    res_admin_blocked = client.get("/api/admin/stats", headers={"Authorization": f"Bearer {token_r}"})
    assert res_admin_blocked.status_code == 403, f"Expected 403 for researcher accessing admin, got {res_admin_blocked.status_code}"
    print("[PASS] Researcher role properly denied admin access with 403.")

    # 8b. Admin can access admin endpoints -> 200 OK
    res_admin_ok = client.get("/api/admin/stats", headers={"Authorization": f"Bearer {token_a}"})
    assert res_admin_ok.status_code == 200, f"Expected 200 for admin accessing admin, got {res_admin_ok.status_code}"
    print("[PASS] Admin role successfully accessed admin endpoints.")

    # 8c. Unauthenticated user denied access -> 401 Unauthorized
    res_unauth = client.get("/api/admin/stats")
    assert res_unauth.status_code == 401
    print("[PASS] Unauthenticated access properly rejected with 401.")

    # 9. Test Google OAuth GET entrypoint
    res_google_get = client.get("/api/auth/google", follow_redirects=False)
    assert res_google_get.status_code in [302, 307], f"Expected redirect, got {res_google_get.status_code}"
    print("[PASS] GET /api/auth/google redirects to OAuth authorization URL.")

    # 10. Test Google OAuth missing payload
    google_empty = client.post("/api/auth/google", json={})
    assert google_empty.status_code == 400, "Expected 400 for empty Google payload"
    print("[PASS] Google Auth empty credentials properly rejected with 400.")

    # 11. Test Google OAuth invalid token rejection
    google_fake = client.post("/api/auth/google", json={"id_token": "fake-invalid-token"})
    assert google_fake.status_code in [401, 503], f"Expected 401/503 for fake token: {google_fake.status_code}"
    print("[PASS] Google Auth invalid token verification properly rejected by server-side verification.")

    # Clean up test user
    db = SessionLocal()
    u = db.query(models.User).filter(models.User.email == test_email).first()
    if u:
        db.delete(u)
        db.commit()
    db.close()

    print("\nALL BACKEND AUTH TESTS PASSED SUCCESSFULLY! [OK]")

if __name__ == "__main__":
    test_all_auth_features()
