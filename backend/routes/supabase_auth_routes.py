import os
import json
import httpx
from fastapi import APIRouter, HTTPException, Body, Header
from backend.services.supabase_service import supabase_service
from utils.logger import LoggerManager

logger = LoggerManager.get_logger("AuthRoutes")

router = APIRouter(prefix="/auth", tags=["Auth"])


def _get_current_user(authorization: str) -> dict:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    token = authorization.split(" ", 1)[1]
    if not token:
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    user = supabase_service.get_user_from_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


@router.post("/signup")
def signup(data: dict = Body(...)):
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    full_name = data.get("full_name", "")

    logger.info(f"[AUTH] POST /auth/signup received for email={email}")

    if not email:
        logger.warning("[AUTH] Signup failed: email is empty")
        raise HTTPException(status_code=400, detail="Email is required")
    if not password:
        logger.warning("[AUTH] Signup failed: password is empty")
        raise HTTPException(status_code=400, detail="Password is required")
    if len(password) < 6:
        logger.warning("[AUTH] Signup failed: password too short")
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    try:
        user = supabase_service.signup_user(email, password, full_name)
        logger.info(f"[AUTH] POST /auth/signup success for user={user.get('id')}")
        return {
            "success": True,
            "user": {"id": user["id"], "email": user["email"]},
            "message": "Account created successfully",
        }
    except HTTPException:
        raise
    except Exception as e:
        err = str(e)
        err_lower = err.lower()
        logger.error(f"[AUTH] Signup error: {err}")
        if "already registered" in err_lower or "duplicate" in err_lower:
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        if "profile creation failed" in err_lower:
            raise HTTPException(status_code=500, detail="Account created but profile setup failed. Please contact support.")
        raise HTTPException(status_code=500, detail=err)


@router.post("/login")
def login(data: dict = Body(...)):
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    logger.info(f"[AUTH] POST /auth/login received for email={email}")

    if not email:
        logger.warning("[AUTH] Login failed: email is empty")
        raise HTTPException(status_code=400, detail="Email is required")
    if not password:
        logger.warning("[AUTH] Login failed: password is empty")
        raise HTTPException(status_code=400, detail="Password is required")

    try:
        result = supabase_service.login_user(email, password)
        user_id = result["user"]["id"]
        logger.info(f"[AUTH] Supabase login successful for user={user_id}, fetching profile")
        profile = supabase_service.get_profile(user_id)
        if not profile:
            logger.warning(f"[AUTH] No profile found for user={user_id}, creating one")
            profile = supabase_service.create_profile(user_id, email, "")
        logger.info(f"[AUTH] Login success for user={user_id}")
        return {
            "success": True,
            "access_token": result["access_token"],
            "refresh_token": result.get("refresh_token", ""),
            "user": {
                "id": user_id,
                "email": result["user"]["email"],
                "full_name": (profile or {}).get("full_name", ""),
                "phone_number": (profile or {}).get("phone_number", ""),
                "country": (profile or {}).get("country", ""),
                "timezone": (profile or {}).get("timezone", ""),
                "avatar_url": (profile or {}).get("avatar_url", ""),
                "subscription_tier": (profile or {}).get("subscription_tier", "free"),
                "risk_profile": (profile or {}).get("risk_profile", "moderate"),
                "onboarding_completed": (profile or {}).get("onboarding_completed", False),
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        err = str(e)
        err_lower = err.lower()
        logger.error(f"[AUTH] Login error for email={email}: {err}")
        if "invalid" in err_lower or "credentials" in err_lower:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        if "email not confirmed" in err_lower or "confirm" in err_lower:
            raise HTTPException(status_code=401, detail="Please confirm your email before logging in. Check your inbox.")
        raise HTTPException(status_code=401, detail=err)


@router.post("/logout")
def logout(authorization: str = Header(default="")):
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    token = authorization.split(" ", 1)[1]
    if token:
        supabase_service.logout_user(token)
    return {"success": True, "message": "Logged out successfully"}


@router.get("/me")
def get_me(authorization: str = Header(default="")):
    user = _get_current_user(authorization)
    profile = supabase_service.get_profile(user["id"])
    return {
        "success": True,
        "data": {
            "id": user["id"],
            "email": user["email"],
            "full_name": (profile or {}).get("full_name", ""),
            "phone_number": (profile or {}).get("phone_number", ""),
            "country": (profile or {}).get("country", ""),
            "timezone": (profile or {}).get("timezone", ""),
            "subscription_tier": (profile or {}).get("subscription_tier", "free"),
            "risk_profile": (profile or {}).get("risk_profile", "moderate"),
            "investment_experience": (profile or {}).get("investment_experience", "beginner"),
            "onboarding_completed": (profile or {}).get("onboarding_completed", False),
            "avatar_url": (profile or {}).get("avatar_url", ""),
        },
    }

# =====================================================
# GOOGLE OAUTH
# =====================================================

@router.post("/google")
def google_login():
    """
    Generates the Supabase Google OAuth URL.
    redirect_to points to the frontend callback page.
    The frontend sends the returned code to POST /auth/exchange for session exchange.
    """
    if not supabase_service.is_available:
        raise HTTPException(status_code=500, detail="Supabase not configured")
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
    try:
        resp = supabase_service.client.auth.sign_in_with_oauth({
            "provider": "google",
            "options": {
                "redirect_to": f"{frontend_url}/auth/callback",
            },
        })
        url = resp.url
        logger.info(f"[AUTH] Google OAuth URL generated")
        return {"success": True, "url": url}
    except Exception as e:
        logger.error(f"[AUTH] Google OAuth URL generation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Google login failed: {e}")


@router.post("/exchange")
def exchange_oauth_code(data: dict = Body(...)):
    """
    Exchanges the OAuth authorization code for a session.
    The PKCE verifier was stored in the Supabase client when POST /auth/google
    was called. This endpoint uses the same client to exchange the code.
    Creates a profile if this is a new user.
    """
    code = data.get("code", "")
    if not code:
        raise HTTPException(status_code=400, detail="Missing authorization code")

    logger.info(f"[AUTH] Exchanging OAuth code for session")

    supabase_url = os.getenv("SUPABASE_URL", "")
    supabase_anon_key = os.getenv("SUPABASE_ANON_KEY", "")

    try:
        if hasattr(supabase_service.client.auth, "exchange_code_for_session"):
            logger.info("[AUTH] Using exchange_code_for_session")
            # Save service role key before exchange (exchange fires SIGNED_IN event
            # which overwrites the Authorization header with user token)
            svc_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
            resp = supabase_service.client.auth.exchange_code_for_session({"auth_code": code})
            # Restore service role key header so PostgREST calls bypass RLS
            bearer_svc = f"Bearer {svc_role_key}"
            supabase_service.client.options.headers["Authorization"] = bearer_svc
            supabase_service.client.auth._headers["Authorization"] = bearer_svc
            # Reset postgrest client so next call uses restored headers
            supabase_service.client._postgrest = None
            logger.info(f"[AUTH] exchange_code_for_session response type: {type(resp).__name__}")
            session = getattr(resp, "session", None)
            logger.info(f"[AUTH] session: {type(session).__name__ if session else 'None'}")
            access_token = session.access_token if session else ""
            logger.info(f"[AUTH] access_token length: {len(access_token) if access_token else 0}")
            user_data = getattr(resp, "user", None)
            user_id = user_data.id if user_data else ""
            email = user_data.email if user_data else ""
            metadata = getattr(user_data, "user_metadata", {}) or {}
            if not isinstance(metadata, dict):
                metadata = {}
            full_name = metadata.get("full_name") or metadata.get("name") or ""
            avatar_url = metadata.get("avatar_url") or metadata.get("picture") or ""
            logger.info(f"[AUTH] OAuth user metadata: full_name='{full_name}' avatar_url='{avatar_url[:50] if avatar_url else ''}'")
        else:
            storage_key = getattr(supabase_service.client.auth, "_storage_key", "supabase.auth.token")
            verifier_key = f"{storage_key}-code-verifier"
            storage = supabase_service.client.auth._storage
            code_verifier = None
            get_item = getattr(storage, "get_item", None)
            if get_item:
                code_verifier = get_item(verifier_key)
            if not code_verifier:
                raise HTTPException(status_code=400, detail="No PKCE verifier found. Call POST /auth/google first.")
            token_url = f"{supabase_url}/auth/v1/token?grant_type=authorization_code"
            headers = {"apikey": supabase_anon_key, "Content-Type": "application/json"}
            body = {"auth_code": code, "code_verifier": code_verifier}
            http_resp = httpx.post(token_url, headers=headers, json=body)
            if http_resp.status_code != 200:
                raise HTTPException(status_code=400, detail=f"Token exchange failed: {http_resp.text}")
            token_data = http_resp.json()
            access_token = token_data.get("access_token", "")
            user_data_raw = token_data.get("user", {})
            user_id = user_data_raw.get("id", "")
            email = user_data_raw.get("email", "")
            metadata = user_data_raw.get("user_metadata", {}) or {}
            full_name = metadata.get("full_name") or metadata.get("name") or ""
            avatar_url = metadata.get("avatar_url") or metadata.get("picture") or ""
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AUTH] Code exchange failed: {e}")
        raise HTTPException(status_code=400, detail=f"Code exchange failed: {e}")

    if not access_token:
        raise HTTPException(status_code=400, detail="Code exchange returned no session")

    logger.info(f"[AUTH] Code exchange succeeded for user={user_id}")

    if user_id:
        profile = supabase_service.get_profile(user_id)
        if not profile:
            logger.info(f"[AUTH] Creating profile for OAuth user {user_id}")
            try:
                profile = supabase_service.create_profile(user_id, email, full_name, avatar_url)
            except Exception as e:
                logger.error(f"[AUTH] Profile creation failed: {e}")
        elif full_name and not profile.get("full_name"):
            logger.info(f"[AUTH] Updating profile full_name for {user_id}: '{full_name}'")
            supabase_service.update_profile(user_id, {"full_name": full_name, "avatar_url": avatar_url})
            profile = supabase_service.get_profile(user_id)

    profile_full_name = (profile or {}).get("full_name") or full_name
    profile_avatar_url = (profile or {}).get("avatar_url") or avatar_url

    return {
        "success": True,
        "access_token": access_token,
        "user": {
            "id": user_id,
            "email": email,
            "full_name": profile_full_name,
            "avatar_url": profile_avatar_url,
            "subscription_tier": (profile or {}).get("subscription_tier", "free"),
            "risk_profile": (profile or {}).get("risk_profile", "moderate"),
            "onboarding_completed": (profile or {}).get("onboarding_completed", True),
        },
    }


@router.get("/verify")
def verify_token(access_token: str = ""):
    """
    Validates an access token (obtained from OAuth hash fragment on the frontend).
    Creates a profile if this is a new user.
    Returns user data matching /auth/me format.
    """
    if not access_token:
        raise HTTPException(status_code=400, detail="access_token is required")
    logger.info(f"[AUTH] Verifying OAuth access_token")
    user = supabase_service.get_user_from_token(access_token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired access token")
    metadata = user.get("user_metadata", {}) or {}
    full_name = metadata.get("full_name") or metadata.get("name") or ""
    avatar_url = metadata.get("avatar_url") or metadata.get("picture") or ""
    profile = supabase_service.get_profile(user["id"])
    if not profile:
        logger.info(f"[AUTH] Creating profile for new OAuth user {user['id']}")
        profile = supabase_service.create_profile(user["id"], user["email"], full_name, avatar_url)
    logger.info(f"[AUTH] OAuth token verified for user={user['id']}")
    return {
        "success": True,
        "access_token": access_token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": (profile or {}).get("full_name", full_name),
            "avatar_url": (profile or {}).get("avatar_url", avatar_url),
            "subscription_tier": (profile or {}).get("subscription_tier", "free"),
            "risk_profile": (profile or {}).get("risk_profile", "moderate"),
            "onboarding_completed": True,
        },
    }


# Keep /register alias for backward compatibility
@router.post("/register")
def register(data: dict = Body(...)):
    return signup(data)
