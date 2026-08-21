import time
import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from app.main import app
from app.database import SessionLocal
from app.config import settings
from app import models

client = TestClient(app)

def test_google_login_account_creation_and_linking():
    db = SessionLocal()
    
    fake_google_user = {
        "sub": "google-oauth2|9876543210",
        "name": "Dr. Google Scholar",
        "email": "scholar.google.test@university.edu",
        "picture": "https://lh3.googleusercontent.com/a/sample-avatar",
        "email_verified": True
    }

    # Clean up test user if exists
    existing = db.query(models.User).filter(models.User.email == fake_google_user["email"]).first()
    if existing:
        db.delete(existing)
        db.commit()
    
    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = fake_google_user
        
        # First Google Login -> New user creation
        res1 = client.post("/api/auth/google", json={"access_token": "valid-mock-google-token"})
        assert res1.status_code == 200
        data1 = res1.json()
        assert "access_token" in data1
        assert data1["user"]["email"] == fake_google_user["email"]
        assert data1["user"]["name"] == fake_google_user["name"]
        assert data1["user"]["google_id"] == fake_google_user["sub"]
        assert data1["user"]["role"] == "Researcher"
        assert data1["user"]["is_admin"] is False

        # Second Google Login with same account -> Login to existing account, NO duplicate created
        res2 = client.post("/api/auth/google", json={"access_token": "valid-mock-google-token"})
        assert res2.status_code == 200
        data2 = res2.json()
        assert data2["user"]["id"] == data1["user"]["id"]
        
        # Verify only 1 user exists in DB with this email
        user_count = db.query(models.User).filter(models.User.email == fake_google_user["email"]).count()
        assert user_count == 1

        # Verify workspace exists for user
        ws_count = db.query(models.Workspace).filter(models.Workspace.user_id == data1["user"]["id"]).count()
        assert ws_count >= 1

        # Clean up
        test_user = db.query(models.User).filter(models.User.id == data1["user"]["id"]).first()
        if test_user:
            db.delete(test_user)
            db.commit()
            
    db.close()

def test_google_id_token_validation():
    db = SessionLocal()
    
    valid_id_token_payload = {
        "iss": "accounts.google.com",
        "aud": settings.GOOGLE_CLIENT_ID or "test-client-id",
        "sub": "google-sub-112233",
        "email": "idtoken.user@university.edu",
        "name": "Prof. Token Verified",
        "picture": "https://lh3.googleusercontent.com/avatar.jpg",
        "email_verified": True,
        "exp": int(time.time()) + 3600
    }

    # Clean up test user if exists
    existing = db.query(models.User).filter(models.User.email == valid_id_token_payload["email"]).first()
    if existing:
        db.delete(existing)
        db.commit()

    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = valid_id_token_payload

        # Test ID Token Verification
        res = client.post("/api/auth/google", json={"id_token": "valid-signed-id-token"})
        assert res.status_code == 200
        data = res.json()
        assert data["user"]["email"] == valid_id_token_payload["email"]
        assert data["user"]["name"] == valid_id_token_payload["name"]

        # Clean up
        test_user = db.query(models.User).filter(models.User.id == data["user"]["id"]).first()
        if test_user:
            db.delete(test_user)
            db.commit()

    db.close()

def test_google_token_rejections():
    # 1. Reject invalid issuer
    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "iss": "evil-issuer.com",
            "email": "bad@attacker.com",
            "email_verified": True,
            "exp": int(time.time()) + 3600
        }
        res = client.post("/api/auth/google", json={"id_token": "token-with-bad-issuer"})
        assert res.status_code == 401
        assert "Invalid Google token issuer" in res.json()["detail"]

    # 2. Reject expired token
    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "iss": "accounts.google.com",
            "email": "expired@university.edu",
            "email_verified": True,
            "exp": int(time.time()) - 500  # expired in past
        }
        res = client.post("/api/auth/google", json={"id_token": "expired-id-token"})
        assert res.status_code == 401
        assert "expired" in res.json()["detail"].lower()

    # 3. Reject unverified email
    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {
            "iss": "accounts.google.com",
            "aud": settings.GOOGLE_CLIENT_ID,
            "email": "unverified@random.com",
            "email_verified": False,
            "exp": int(time.time()) + 3600
        }
        res = client.post("/api/auth/google", json={"id_token": "unverified-email-token"})
        assert res.status_code == 400
        assert "verified email" in res.json()["detail"].lower()

def test_google_oauth_callback_flow():
    # 1. User cancelled flow
    res_cancel = client.get("/api/auth/google/callback?error=access_denied", follow_redirects=False)
    assert res_cancel.status_code in [302, 307]
    assert "error=cancelled" in res_cancel.headers["location"]

    # 2. Missing code flow
    res_no_code = client.get("/api/auth/google/callback", follow_redirects=False)
    assert res_no_code.status_code in [302, 307]
    assert "error=cancelled" in res_no_code.headers["location"]

    # 3. Missing server config flow (when client ID/secret are empty)
    with patch.object(settings, "GOOGLE_CLIENT_ID", ""):
        res_no_cfg = client.get("/api/auth/google/callback?code=mock_code", follow_redirects=False)
        assert res_no_cfg.status_code in [302, 307]
        assert "error=oauth_config_missing" in res_no_cfg.headers["location"]

    # 4. State mismatch flow
    with patch.object(settings, "GOOGLE_CLIENT_ID", "mock-client-id"), \
         patch.object(settings, "GOOGLE_CLIENT_SECRET", "mock-secret"):
        client.cookies.set("oauth_state", "correct_state_val")
        res_mismatch = client.get("/api/auth/google/callback?code=mock_code&state=wrong_state", follow_redirects=False)
        assert res_mismatch.status_code in [302, 307]
        assert "error=state_mismatch" in res_mismatch.headers["location"]

    # 5. Successful OAuth authorization code callback flow
    db = SessionLocal()
    oauth_email = "oauth.scholar.flow@university.edu"
    existing = db.query(models.User).filter(models.User.email == oauth_email).first()
    if existing:
        db.delete(existing)
        db.commit()

    with patch.object(settings, "GOOGLE_CLIENT_ID", "mock-client-id"), \
         patch.object(settings, "GOOGLE_CLIENT_SECRET", "mock-secret"), \
         patch("requests.post") as mock_token_post, \
         patch("requests.get") as mock_userinfo_get:
        
        # Mock Google token response
        mock_token_post.return_value.status_code = 200
        mock_token_post.return_value.json.return_value = {
            "access_token": "mock-oauth-access-token",
            "token_type": "Bearer",
            "expires_in": 3600
        }

        # Mock Google userinfo response
        mock_userinfo_get.return_value.status_code = 200
        mock_userinfo_get.return_value.json.return_value = {
            "sub": "google-user-998877",
            "email": oauth_email,
            "name": "Dr. OAuth Scholar",
            "picture": "https://lh3.googleusercontent.com/avatar.jpg",
            "email_verified": True
        }

        client.cookies.set("oauth_state", "valid_secret_state")
        res_success = client.get(
            "/api/auth/google/callback?code=valid_auth_code&state=valid_secret_state",
            follow_redirects=False
        )
        assert res_success.status_code in [302, 307]
        loc = res_success.headers["location"]
        assert "token=" in loc
        assert "error=" not in loc

        # Verify user was created in database
        created_user = db.query(models.User).filter(models.User.email == oauth_email).first()
        assert created_user is not None
        assert created_user.name == "Dr. OAuth Scholar"
        assert created_user.login_method == "google"

        # Cleanup
        db.delete(created_user)
        db.commit()
    db.close()

if __name__ == "__main__":
    test_google_login_account_creation_and_linking()
    test_google_id_token_validation()
    test_google_token_rejections()
    test_google_oauth_callback_flow()
    print("All Google flow tests executed successfully!")
