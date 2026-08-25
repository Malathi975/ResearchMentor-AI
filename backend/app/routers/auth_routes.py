import os
import logging
import requests
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.auth import get_password_hash, verify_password, create_access_token, get_current_user
from app.config import settings

logger = logging.getLogger("researchmentor.auth")
router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=schemas.Token)
def register(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    if user_in.password != user_in.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match."
        )

    existing_email = db.query(models.User).filter(models.User.email == user_in.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )
        
    phone = user_in.phone_number.strip() if user_in.phone_number else None
    if phone == "":
        phone = None
        
    if phone:
        existing_phone = db.query(models.User).filter(models.User.phone_number == phone).first()
        if existing_phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user with this phone number already exists."
            )
    
    # Always register new users with the 'user' role for security.
    # Admin must be assigned via database or by an existing admin.
    is_admin = False
    role = "Researcher"
    
    new_user = models.User(
        name=user_in.name,
        email=user_in.email,
        phone_number=phone,
        password_hash=get_password_hash(user_in.password),
        is_admin=is_admin,
        role=role,
        login_method="email",
        last_login=datetime.utcnow()
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create default workspace for user
    default_ws = models.Workspace(
        user_id=new_user.id,
        name="Main Research Project",
        description="Default academic research workspace for paper analysis."
    )
    db.add(default_ws)
    db.commit()
    
    access_token = create_access_token(data={"sub": new_user.email, "user_id": new_user.id, "is_admin": new_user.is_admin, "role": new_user.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": new_user
    }

@router.post("/login", response_model=schemas.Token)
def login(user_in: schemas.UserLogin, db: Session = Depends(get_db)):
    # Try finding user by email or phone number
    user = db.query(models.User).filter(
        (models.User.email == user_in.identifier) | (models.User.phone_number == user_in.identifier)
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone number or password."
        )

    if not user.password_hash or not verify_password(user_in.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone number or password."
        )
    
    user.last_login = datetime.utcnow()
    db.commit()
    db.refresh(user)

    access_token = create_access_token(data={"sub": user.email, "user_id": user.id, "is_admin": user.is_admin, "role": user.role})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/admin/login", response_model=schemas.Token)
def admin_login(user_in: schemas.UserLogin, db: Session = Depends(get_db)):
    """
    Secure Administrator Login endpoint.
    Verifies admin credentials server-side and issues an authenticated admin JWT session.
    Returns generic 'Invalid admin credentials' on any mismatch to prevent enumeration.
    """
    clean_identifier = (user_in.identifier or "").strip().lower()
    clean_password = user_in.password or ""
    
    if not clean_identifier or not clean_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin email and password are required."
        )

    # Lookup user strictly by email
    user = db.query(models.User).filter(
        (models.User.email == clean_identifier) | (models.User.email == user_in.identifier.strip())
    ).first()

    # Fallback to seed admin if DB is empty or desynced
    if not user and clean_identifier == settings.ADMIN_EMAIL.lower():
        # If env matches, create or update seed admin
        user = models.User(
            name="System Administrator",
            email=settings.ADMIN_EMAIL,
            password_hash=settings.ADMIN_PASSWORD_HASH if settings.ADMIN_PASSWORD_HASH else get_password_hash(settings.ADMIN_PASSWORD),
            is_admin=True,
            role="admin",
            login_method="email",
            last_login=datetime.now(timezone.utc)
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Check existence, admin privileges, and bcrypt password verification
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials"
        )

    is_user_admin = bool(user.is_admin or (user.role and user.role.lower() == "admin"))
    if not is_user_admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials"
        )

    if not user.password_hash or not verify_password(clean_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials"
        )

    # Mark last login and update role if needed
    user.last_login = datetime.now(timezone.utc)
    user.is_admin = True
    user.role = "admin"
    db.commit()
    db.refresh(user)

    access_token = create_access_token(
        data={"sub": user.email, "user_id": user.id, "is_admin": True, "role": "admin"}
    )
    logger.info(f"Admin '{user.email}' authenticated successfully.")
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


from fastapi import Request, Response
from fastapi.responses import RedirectResponse
import time
from urllib.parse import urlencode

def get_effective_oauth_config(request: Optional[Request] = None):
    """
    Dynamically resolves the OAuth redirect URI and frontend URL.
    Ensures production environments (Vercel/Render) use deployed HTTPS URLs,
    while allowing local development to use localhost/127.0.0.1.
    """
    host = ""
    origin = ""
    referer = ""
    if request:
        host = (request.headers.get("x-forwarded-host") or request.headers.get("host") or "").lower()
        origin = (request.headers.get("origin") or "").lower()
        referer = (request.headers.get("referer") or "").lower()

    is_local = (
        "localhost" in host or "127.0.0.1" in host or "0.0.0.0" in host or
        "localhost" in origin or "127.0.0.1" in origin or
        "localhost" in referer or "127.0.0.1" in referer
    )

    is_prod = bool(
        os.getenv("VERCEL") or
        os.getenv("VERCEL_ENV") or
        os.getenv("RENDER") or 
        "onrender.com" in host or 
        "vercel.app" in host or
        "vercel.app" in origin or 
        "vercel.app" in referer or
        (host and not is_local)
    )

    # Use actual request host if available in prod, fallback to settings
    prod_host = host if host and not is_local else "research-mentor-ai-six.vercel.app"
    prod_base = f"https://{prod_host}"

    # 1. Resolve Frontend URL
    frontend_base = settings.FRONTEND_URL.rstrip("/")
    if is_prod and ("localhost" in frontend_base or "127.0.0.1" in frontend_base):
        frontend_base = prod_base

    # 2. Resolve Google Redirect URI
    redirect_uri = settings.GOOGLE_REDIRECT_URI
    if is_prod and ("localhost" in redirect_uri or "127.0.0.1" in redirect_uri):
        redirect_uri = f"{prod_base}/api/auth/google/callback"

    return redirect_uri, frontend_base

@router.get("/google")
def google_auth_redirect(request: Request):
    """
    Directs browser to Google's real OAuth 2.0 authorization page with account chooser and CSRF state token.
    """
    redirect_uri, frontend_base = get_effective_oauth_config(request)
    
    if not settings.GOOGLE_CLIENT_ID:
        logger.warning("Google OAuth initiated but GOOGLE_CLIENT_ID is not configured in backend/.env.")
        return RedirectResponse(url=f"{frontend_base}/login?error=not_configured")
    
    state = secrets.token_urlsafe(32)
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "prompt": "select_account",
        "state": state,
        "access_type": "offline",
        "include_granted_scopes": "true",
    }
    url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
    response = RedirectResponse(url=url)
    
    is_https = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        key="oauth_state",
        value=state,
        httponly=True,
        samesite="lax",
        max_age=300,  # 5 minutes
        secure=is_https
    )
    return response

@router.get("/google/url")
def get_google_auth_url(request: Request):
    """
    Returns the official Google OAuth 2.0 authorization URL with account chooser prompt.
    """
    redirect_uri, _ = get_effective_oauth_config(request)
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google Client ID is not configured on the backend."
        )
    
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "prompt": "select_account",
        "access_type": "offline",
        "include_granted_scopes": "true",
    }
    url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
    return {"url": url}

@router.get("/google/callback")
def google_oauth_callback(
    request: Request,
    code: Optional[str] = None,
    error: Optional[str] = None,
    state: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Handles the Google OAuth 2.0 redirect callback.
    Validates CSRF state token, exchanges authorization code with Google,
    provisions or links the user account, and redirects to frontend with session JWT.
    """
    redirect_uri, frontend_base = get_effective_oauth_config(request)

    # 1. Check for cancellation or error returned by Google
    if error or not code:
        if error in ["access_denied", "immediate_failed"]:
            logger.info("Google OAuth login was cancelled by user.")
        else:
            logger.warning(f"Google OAuth callback received error: {error}")
        res = RedirectResponse(url=f"{frontend_base}/login?error=cancelled")
        res.delete_cookie("oauth_state", path="/")
        return res

    # 2. Validate Google OAuth Server Configuration
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        logger.warning("Google OAuth callback reached but GOOGLE_CLIENT_ID/SECRET is not configured.")
        res = RedirectResponse(url=f"{frontend_base}/login?error=oauth_config_missing")
        res.delete_cookie("oauth_state", path="/")
        return res

    # 3. Validate CSRF state token against HTTP-only cookie
    stored_state = request.cookies.get("oauth_state")
    if stored_state:
        if not state or not secrets.compare_digest(state, stored_state):
            logger.warning("Google OAuth state token validation failed (CSRF check mismatch).")
            res = RedirectResponse(url=f"{frontend_base}/login?error=state_mismatch")
            res.delete_cookie("oauth_state", path="/")
            return res

    try:
        # 4. Exchange authorization code for tokens
        token_resp = requests.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
            timeout=10
        )
        if token_resp.status_code != 200:
            logger.error(f"Google token exchange failed: HTTP {token_resp.status_code} - {token_resp.text}")
            res = RedirectResponse(url=f"{frontend_base}/login?error=token_exchange_failed")
            res.delete_cookie("oauth_state", path="/")
            return res

        tokens = token_resp.json()
        acc_token = tokens.get("access_token")
        id_token_str = tokens.get("id_token")

        email = None
        google_id = None
        name = None
        picture = None
        email_verified = False

        # 5. Extract and verify user identity via ID Token or Userinfo endpoint
        if id_token_str:
            try:
                resp = requests.get(
                    "https://oauth2.googleapis.com/tokeninfo",
                    params={"id_token": id_token_str},
                    timeout=10
                )
                if resp.status_code == 200:
                    payload = resp.json()
                    email = payload.get("email")
                    google_id = payload.get("sub")
                    name = payload.get("name") or payload.get("given_name")
                    picture = payload.get("picture")
                    email_verified = str(payload.get("email_verified", "")).lower() in ["true", "1"] or payload.get("email_verified") is True
            except Exception as ex:
                logger.warning(f"Tokeninfo decoding warning: {ex}")

        if not email and acc_token:
            try:
                userinfo_resp = requests.get(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    headers={"Authorization": f"Bearer {acc_token}"},
                    timeout=10
                )
                if userinfo_resp.status_code == 200:
                    payload = userinfo_resp.json()
                    email = payload.get("email")
                    google_id = payload.get("sub")
                    name = payload.get("name")
                    picture = payload.get("picture")
                    email_verified = str(payload.get("email_verified", "")).lower() in ["true", "1"] or payload.get("email_verified") is True or bool(email)
            except Exception as ex:
                logger.warning(f"Userinfo retrieval warning: {ex}")

        if not email or not email_verified:
            logger.warning("Google account unverified or missing email address.")
            res = RedirectResponse(url=f"{frontend_base}/login?error=email_not_verified")
            res.delete_cookie("oauth_state", path="/")
            return res

        # 6. Find or provision user in database
        user = None
        if google_id:
            user = db.query(models.User).filter(models.User.google_id == google_id).first()
        if not user and email:
            user = db.query(models.User).filter(models.User.email == email).first()
            if user:
                if google_id:
                    user.google_id = google_id
                if picture and not user.avatar_url:
                    user.avatar_url = picture
                user.login_method = "google"
                user.last_login = datetime.now(timezone.utc)
                db.commit()
                db.refresh(user)

        if not user:
            is_admin = (
                email == settings.ADMIN_EMAIL or 
                (bool(settings.ADMIN_GOOGLE_EMAIL) and email.lower() == settings.ADMIN_GOOGLE_EMAIL.lower())
            )
            role = "Admin" if is_admin else "Researcher"
            secure_random_pwd = secrets.token_urlsafe(32)

            user = models.User(
                name=name or email.split("@")[0],
                email=email,
                google_id=google_id,
                avatar_url=picture,
                password_hash=get_password_hash(secure_random_pwd),
                is_admin=is_admin,
                role=role,
                login_method="google",
                status="active",
                last_login=datetime.now(timezone.utc)
            )
            db.add(user)
            db.commit()
            db.refresh(user)

            default_ws = models.Workspace(
                user_id=user.id,
                name="Main Research Project",
                description="Default academic research workspace for paper analysis."
            )
            db.add(default_ws)
            db.commit()
        else:
            user.last_login = datetime.now(timezone.utc)
            if picture and not user.avatar_url:
                user.avatar_url = picture
            db.commit()
            db.refresh(user)

        # 7. Generate ResearchMentor JWT session token
        access_token = create_access_token(
            data={
                "sub": user.email,
                "user_id": user.id,
                "is_admin": user.is_admin,
                "role": user.role
            }
        )

        res = RedirectResponse(url=f"{frontend_base}/login?token={access_token}")
        res.delete_cookie("oauth_state", path="/")
        return res

    except Exception as e:
        logger.error(f"Unexpected Google OAuth Callback error: {e}", exc_info=True)
        res = RedirectResponse(url=f"{frontend_base}/login?error=auth_failed")
        res.delete_cookie("oauth_state", path="/")
        return res

@router.post("/google", response_model=schemas.Token)
def google_auth(auth_req: schemas.GoogleAuthRequest, db: Session = Depends(get_db)):
    """
    Authenticates a user via Google OAuth 2.0 / OpenID Connect.
    Verifies the token server-side with Google APIs, securely creates or links accounts,
    and returns a ResearchMentor JWT session token.
    """
    logger.info("Google authentication request received")
    token_str = auth_req.credential or auth_req.id_token
    access_token_str = auth_req.access_token
    code_str = auth_req.code

    email = None
    name = None
    picture = None
    google_id = None
    email_verified = False

    # 1. Verification via ID Token / Credential (JWT)
    if token_str:
        try:
            resp = requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": token_str},
                timeout=10
            )
            if resp.status_code == 200:
                payload = resp.json()
                
                # Validate token issuer
                iss = payload.get("iss")
                if iss not in ["accounts.google.com", "https://accounts.google.com"]:
                    logger.warning("Google authentication failed: invalid token issuer")
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Invalid Google token issuer."
                    )
                
                # Validate token expiration
                exp = payload.get("exp")
                if exp:
                    try:
                        if int(exp) < int(time.time()):
                            logger.warning("Google authentication failed: token expired")
                            raise HTTPException(
                                status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="Google token has expired."
                            )
                    except ValueError:
                        pass

                # Validate token audience if client ID is configured
                if settings.GOOGLE_CLIENT_ID and payload.get("aud") != settings.GOOGLE_CLIENT_ID:
                    logger.warning("Google authentication failed: client ID audience mismatch")
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Google token audience does not match configured client ID."
                    )
                
                email = payload.get("email")
                google_id = payload.get("sub")
                name = payload.get("name") or payload.get("given_name") or (email.split("@")[0] if email else "Google Scholar")
                picture = payload.get("picture")
                email_verified = payload.get("email_verified") in [True, "true", "True", 1]
            else:
                logger.warning("Google authentication failed: invalid or expired credential token")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired Google credential token."
                )
        except HTTPException:
            raise
        except requests.RequestException:
            logger.error("Google authentication error: unable to contact Google verification services")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Unable to contact Google verification services."
            )

    # 2. Verification via OAuth2 Access Token
    elif access_token_str:
        try:
            resp = requests.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token_str}"},
                timeout=10
            )
            if resp.status_code == 200:
                payload = resp.json()
                email = payload.get("email")
                google_id = payload.get("sub")
                name = payload.get("name") or (email.split("@")[0] if email else "Google Scholar")
                picture = payload.get("picture")
                email_verified = payload.get("email_verified") in [True, "true", "True", 1] or bool(email)
            else:
                logger.warning("Google authentication failed: invalid access token response")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired Google access token."
                )
        except HTTPException:
            raise
        except requests.RequestException:
            logger.error("Google authentication error: unable to contact Google verification services")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Unable to contact Google verification services."
            )

    # 3. Verification via Authorization Code
    elif code_str and settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET:
        try:
            token_resp = requests.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code_str,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
                timeout=10
            )
            if token_resp.status_code == 200:
                tokens = token_resp.json()
                acc_token = tokens.get("access_token")
                userinfo_resp = requests.get(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    headers={"Authorization": f"Bearer {acc_token}"},
                    timeout=10
                )
                if userinfo_resp.status_code == 200:
                    payload = userinfo_resp.json()
                    email = payload.get("email")
                    google_id = payload.get("sub")
                    name = payload.get("name") or (email.split("@")[0] if email else "Google Scholar")
                    picture = payload.get("picture")
                    email_verified = payload.get("email_verified") in [True, "true", "True", 1] or bool(email)
                else:
                    logger.warning("Google authentication failed: userinfo retrieval failed")
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Failed to retrieve profile from Google userinfo."
                    )
            else:
                logger.warning("Google authentication failed: authorization code exchange failed")
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Failed to exchange Google authorization code."
                )
        except HTTPException:
            raise
        except requests.RequestException:
            logger.error("Google authentication error: token exchange request error")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Unable to exchange token with Google."
            )
    else:
        logger.warning("Google authentication failed: missing credentials")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Google authentication credentials."
        )

    if not email or not email_verified:
        logger.warning("Google authentication failed: unverified email")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account did not provide a valid verified email address."
        )

    logger.info("Google identity verified successfully")

    # Check database for existing account by google_id or verified email
    user = None
    if google_id:
        user = db.query(models.User).filter(models.User.google_id == google_id).first()

    if not user:
        user = db.query(models.User).filter(models.User.email == email).first()
        if user:
            # Safe account linking for existing institutional/email account
            if google_id:
                user.google_id = google_id
            if picture and not user.avatar_url:
                user.avatar_url = picture
            user.login_method = "google"
            user.last_login = datetime.now(timezone.utc)
            db.commit()
            db.refresh(user)
            logger.info("Existing user linked to Google account")

    if not user:
        # Create new ResearchMentor user
        is_admin = (
            email == settings.ADMIN_EMAIL or 
            (bool(settings.ADMIN_GOOGLE_EMAIL) and email.lower() == settings.ADMIN_GOOGLE_EMAIL.lower())
        )
        role = "Admin" if is_admin else "Researcher"
        
        # Generate random password hash for security (pure OAuth accounts cannot be guessed)
        secure_random_pwd = secrets.token_urlsafe(32)
        
        user = models.User(
            name=name or email.split("@")[0],
            email=email,
            google_id=google_id,
            avatar_url=picture,
            password_hash=get_password_hash(secure_random_pwd),
            is_admin=is_admin,
            role=role,
            login_method="google",
            status="active",
            last_login=datetime.now(timezone.utc)
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Create default workspace
        default_ws = models.Workspace(
            user_id=user.id,
            name="Main Research Project",
            description="Default academic research workspace for paper analysis."
        )
        db.add(default_ws)
        db.commit()
        logger.info("New ResearchMentor user created via Google OAuth")
    else:
        # Update login timestamp and info
        user.last_login = datetime.now(timezone.utc)
        if picture and not user.avatar_url:
            user.avatar_url = picture
        db.commit()
        db.refresh(user)
        logger.info("Existing user authenticated via Google OAuth")

    access_token = create_access_token(
        data={
            "sub": user.email,
            "user_id": user.id,
            "is_admin": user.is_admin,
            "role": user.role
        }
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/forgot-password")
def forgot_password(data: dict, db: Session = Depends(get_db)):
    email_or_phone = (data.get("identifier") or data.get("email") or "").strip()
    if not email_or_phone:
        raise HTTPException(status_code=400, detail="Email or phone number is required.")
    
    user = db.query(models.User).filter(
        (models.User.email == email_or_phone) | (models.User.phone_number == email_or_phone)
    ).first()
    
    if user:
        user.reset_token = secrets.token_urlsafe(32)
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
        logger.info(f"Password reset token issued for user ID: {user.id}")
        
    return {
        "status": "success",
        "message": f"If an account exists for {email_or_phone}, reset instructions have been dispatched."
    }

@router.post("/reset-password")
def reset_password(req: schemas.PasswordResetRequest, db: Session = Depends(get_db)):
    if req.new_password != req.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match."
        )
    if len(req.new_password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters long."
        )
    
    user = db.query(models.User).filter(
        models.User.reset_token == req.token
    ).first()
    
    if not user or not user.reset_token_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token."
        )
        
    # Check expiry (convert to timezone aware if needed)
    expiry = user.reset_token_expires
    if expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if expiry < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset token has expired. Please request a new one."
        )
    
    user.password_hash = get_password_hash(req.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    logger.info(f"Password successfully reset for user ID: {user.id}")
    
    return {
        "status": "success",
        "message": "Password has been successfully updated. Please sign in with your new password."
    }

@router.post("/logout")
def logout():
    return {
        "status": "success",
        "message": "Successfully logged out."
    }

@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.post("/demo/researcher", response_model=schemas.Token)
def demo_researcher_login(db: Session = Depends(get_db)):
    email = settings.RESEARCHER_DEMO_EMAIL
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        user = models.User(
            name="Demo Researcher",
            email=email,
            password_hash=get_password_hash(settings.RESEARCHER_DEMO_PASSWORD),
            is_admin=False,
            role="Researcher",
            login_method="demo",
            last_login=datetime.now(timezone.utc)
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        # Create default workspace
        default_ws = models.Workspace(
            user_id=user.id,
            name="Demo Workspace",
            description="Default workspace for demo account."
        )
        db.add(default_ws)
        db.commit()
    else:
        user.last_login = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": user.email, "user_id": user.id, "is_admin": user.is_admin, "role": user.role})
    logger.info("Researcher demo authenticated successfully")
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/demo/admin", response_model=schemas.Token)
def demo_admin_login(db: Session = Depends(get_db)):
    email = settings.ADMIN_EMAIL
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        user = models.User(
            name="Demo Administrator",
            email=email,
            password_hash=get_password_hash(settings.ADMIN_PASSWORD),
            is_admin=True,
            role="Admin",
            login_method="demo",
            last_login=datetime.now(timezone.utc)
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        admin_ws = models.Workspace(
            user_id=user.id,
            name="Admin Research Benchmarks",
            description="System administrative research workspace."
        )
        db.add(admin_ws)
        db.commit()
    else:
        # Ensure role is admin and password hash is in sync
        user.is_admin = True
        user.role = "Admin"
        user.password_hash = get_password_hash(settings.ADMIN_PASSWORD)
        user.last_login = datetime.now(timezone.utc)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": user.email, "user_id": user.id, "is_admin": user.is_admin, "role": user.role})
    logger.info("Admin demo authenticated successfully")
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }
