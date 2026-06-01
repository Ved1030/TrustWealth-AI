import traceback
import concurrent.futures
from fastapi import APIRouter, HTTPException, Body, UploadFile, File
from backend.services.supabase_service import supabase_service
from utils.logger import LoggerManager

QUERY_TIMEOUT = 6  # max seconds per Supabase query to prevent hanging

logger = LoggerManager.get_logger("SettingsRoutes")

router = APIRouter(prefix="/settings", tags=["Settings"])

PREF_DEFAULTS = {
    "theme": "dark",
    "language": "english",
    "default_dashboard": "dashboard",
    "chart_preference": "candlestick",
    "currency": "inr",
    "number_format": "indian",
}

NOTIF_DEFAULTS = {
    "price_alerts": True,
    "ai_recommendations": True,
    "risk_warnings": True,
    "email_digest": False,
    "email_digest_frequency": "daily",
}

SEC_DEFAULTS = {
    "two_factor_enabled": False,
    "last_login": None,
    "email_verified": False,
    "risk_score": "low",
    "trusted_devices_count": 0,
}

PORTFOLIO_DEFAULTS = {
    "risk_appetite": "moderate",
    "investment_horizon": "1-3 years",
    "target_return": 12.0,
    "preferred_sectors": [],
    "preferred_market": "global",
}


def call_with_timeout(func, args=(), kwargs=None, timeout=QUERY_TIMEOUT):
    if kwargs is None:
        kwargs = {}
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    try:
        future = pool.submit(func, *args, **kwargs)
        return future.result(timeout=timeout)
    finally:
        pool.shutdown(wait=False)  # never block on hanging threads


def try_get_or_create(section_name: str, user_id: str, get_fn, upsert_fn, defaults: dict) -> dict:
    try:
        print(f"[SETTINGS] {section_name}: fetching for user={user_id}")
        existing = call_with_timeout(get_fn, (user_id,))
        if existing:
            print(f"[SETTINGS] {section_name}: found existing row")
            return dict(existing)
        print(f"[SETTINGS] {section_name}: no existing row, upserting defaults")
        created = call_with_timeout(upsert_fn, (user_id, defaults))
        if created:
            return dict(created)
        print(f"[SETTINGS] {section_name}: upsert returned empty, using hardcoded defaults")
        return dict(defaults)
    except concurrent.futures.TimeoutError:
        print(f"[SETTINGS] {section_name}: TIMEOUT after {QUERY_TIMEOUT}s for user={user_id}, using defaults")
        return dict(defaults)
    except Exception as e:
        print(f"[SETTINGS] {section_name}: ERROR for user={user_id}: {e}")
        traceback.print_exc()
        return dict(defaults)


def get_or_create_preferences(user_id: str) -> dict:
    return try_get_or_create(
        "preferences", user_id,
        supabase_service.get_user_settings,
        supabase_service.upsert_user_settings,
        PREF_DEFAULTS,
    )


def get_or_create_notifications(user_id: str) -> dict:
    return try_get_or_create(
        "notifications", user_id,
        supabase_service.get_notification_settings,
        supabase_service.upsert_notification_settings,
        NOTIF_DEFAULTS,
    )


def get_or_create_security(user_id: str) -> dict:
    sec = try_get_or_create(
        "security", user_id,
        supabase_service.get_security_settings,
        supabase_service.upsert_security_settings,
        SEC_DEFAULTS,
    )
    try:
        print(f"[SETTINGS] security: fetching profile for user={user_id}")
        profile = call_with_timeout(supabase_service.get_profile, (user_id,))
        if profile:
            sec["email_verified"] = bool(profile.get("email"))
            sec["created_at"] = str(profile.get("created_at", ""))
            sec["last_login"] = str(profile.get("updated_at", ""))
            print(f"[SETTINGS] security: merged profile data")
    except Exception as e:
        print(f"[SETTINGS] security: profile merge error: {e}")
    return sec


def get_or_create_portfolio_preferences(user_id: str) -> dict:
    return try_get_or_create(
        "portfolio_preferences", user_id,
        supabase_service.get_portfolio_preferences,
        supabase_service.upsert_portfolio_preferences,
        PORTFOLIO_DEFAULTS,
    )


def get_or_create_profile(user_id: str) -> dict:
    try:
        print(f"[SETTINGS] profile: fetching for user={user_id}")
        profile = call_with_timeout(supabase_service.get_profile, (user_id,))
        if profile:
            return dict(profile)
        print(f"[SETTINGS] profile: no profile found")
        return {}
    except Exception as e:
        print(f"[SETTINGS] profile: ERROR for user={user_id}: {e}")
        traceback.print_exc()
        return {}


# =====================================================
# ALL SETTINGS (batch get — each section independent)
# =====================================================

@router.get("/{user_id}/all")
def get_all_settings(user_id: str):
    print(f"\n[SETTINGS] ======== GET /settings/{user_id}/all ========")
    print(f"[SETTINGS] Loading all settings for user={user_id}")

    try:
        prefs = get_or_create_preferences(user_id)
        print(f"[SETTINGS] preferences result: {type(prefs).__name__}")

        notifs = get_or_create_notifications(user_id)
        print(f"[SETTINGS] notifications result: {type(notifs).__name__}")

        sec = get_or_create_security(user_id)
        print(f"[SETTINGS] security result: {type(sec).__name__}")

        pp = get_or_create_portfolio_preferences(user_id)
        print(f"[SETTINGS] portfolio_preferences result: {type(pp).__name__}")

        profile = get_or_create_profile(user_id)
        print(f"[SETTINGS] profile result: {type(profile).__name__}")

        result = {
            "success": True,
            "data": {
                "preferences": prefs,
                "notifications": notifs,
                "security": sec,
                "portfolio_preferences": pp,
                "profile": profile,
            },
        }
        print(f"[SETTINGS] ======== DONE /settings/{user_id}/all ========\n")
        return result
    except Exception as e:
        print(f"[SETTINGS] ======== ERROR /settings/{user_id}/all: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# PREFERENCES
# =====================================================

@router.get("/{user_id}/preferences")
def get_preferences(user_id: str):
    print(f"\n[SETTINGS] GET /settings/{user_id}/preferences")
    try:
        data = get_or_create_preferences(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        print(f"[SETTINGS] GET preferences ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}


@router.put("/{user_id}/preferences")
@router.patch("/{user_id}/preferences")
def update_preferences(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] PUT/PATCH /settings/{user_id}/preferences body={data}")
    allowed = {}
    for field in ("theme", "language", "default_dashboard", "chart_preference", "currency", "number_format"):
        if field in data:
            allowed[field] = data[field]
    if not allowed:
        return {"success": False, "error": "No valid preferences to update"}
    try:
        result = call_with_timeout(supabase_service.upsert_user_settings, (user_id, allowed))
        if not result:
            return {"success": False, "error": "Failed to update preferences - upsert returned empty"}
        return {"success": True, "data": result}
    except concurrent.futures.TimeoutError:
        return {"success": False, "error": "Preferences update timed out"}
    except Exception as e:
        print(f"[SETTINGS] PUT/PATCH preferences ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# NOTIFICATIONS
# =====================================================

@router.get("/{user_id}/notifications")
def get_notifications(user_id: str):
    print(f"\n[SETTINGS] GET /settings/{user_id}/notifications")
    try:
        data = get_or_create_notifications(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        print(f"[SETTINGS] GET notifications ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}


@router.put("/{user_id}/notifications")
@router.patch("/{user_id}/notifications")
def update_notifications(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] PUT/PATCH /settings/{user_id}/notifications body={data}")
    allowed = {}
    for field in ("price_alerts", "ai_recommendations", "risk_warnings", "email_digest", "email_digest_frequency"):
        if field in data:
            allowed[field] = data[field]
    if not allowed:
        return {"success": False, "error": "No valid notification settings to update"}
    try:
        result = call_with_timeout(supabase_service.upsert_notification_settings, (user_id, allowed))
        if not result:
            return {"success": False, "error": "Failed to update notifications"}
        return {"success": True, "data": result}
    except concurrent.futures.TimeoutError:
        return {"success": False, "error": "Notifications update timed out"}
    except Exception as e:
        print(f"[SETTINGS] PUT notifications ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# SECURITY SETTINGS
# =====================================================

@router.get("/{user_id}/security")
def get_security(user_id: str):
    print(f"\n[SETTINGS] GET /settings/{user_id}/security")
    try:
        data = get_or_create_security(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        print(f"[SETTINGS] GET security ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}


@router.put("/{user_id}/security")
@router.patch("/{user_id}/security")
def update_security(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] PUT/PATCH /settings/{user_id}/security body={data}")
    allowed = {}
    for field in ("two_factor_enabled",):
        if field in data:
            allowed[field] = data[field]
    if not allowed:
        return {"success": False, "error": "No valid security settings to update"}
    try:
        result = call_with_timeout(supabase_service.upsert_security_settings, (user_id, allowed))
        if not result:
            return {"success": False, "error": "Failed to update security settings"}
        return {"success": True, "data": result}
    except concurrent.futures.TimeoutError:
        return {"success": False, "error": "Security update timed out"}
    except Exception as e:
        print(f"[SETTINGS] PUT security ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# PORTFOLIO PREFERENCES
# =====================================================

@router.get("/{user_id}/portfolio-preferences")
def get_portfolio_preferences(user_id: str):
    print(f"\n[SETTINGS] GET /settings/{user_id}/portfolio-preferences")
    try:
        data = get_or_create_portfolio_preferences(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        print(f"[SETTINGS] GET portfolio-preferences ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}


@router.put("/{user_id}/portfolio-preferences")
@router.patch("/{user_id}/portfolio-preferences")
def update_portfolio_preferences(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] PUT/PATCH /settings/{user_id}/portfolio-preferences body={data}")
    allowed = {}
    for field in ("risk_appetite", "investment_horizon", "target_return", "preferred_sectors", "preferred_market"):
        if field in data:
            allowed[field] = data[field]
    if not allowed:
        return {"success": False, "error": "No valid portfolio preferences to update"}
    try:
        result = call_with_timeout(supabase_service.upsert_portfolio_preferences, (user_id, allowed))
        if not result:
            return {"success": False, "error": "Failed to update portfolio preferences"}
        return {"success": True, "data": result}
    except concurrent.futures.TimeoutError:
        return {"success": False, "error": "Portfolio preferences update timed out"}
    except Exception as e:
        print(f"[SETTINGS] PUT portfolio-preferences ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# PROFILE
# =====================================================

@router.patch("/{user_id}/profile")
def update_settings_profile(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] PATCH /settings/{user_id}/profile body={data}")
    allowed = {}
    for field in ("full_name", "phone_number", "country", "timezone"):
        if field in data:
            allowed[field] = data[field]
    if not allowed:
        return {"success": False, "error": "No valid profile fields to update"}
    try:
        result = call_with_timeout(supabase_service.update_profile, (user_id, allowed))
        if not result:
            return {"success": False, "error": "Failed to update profile"}
        return {"success": True, "data": result}
    except concurrent.futures.TimeoutError:
        return {"success": False, "error": "Profile update timed out"}
    except Exception as e:
        print(f"[SETTINGS] PATCH profile ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# AVATAR UPLOAD
# =====================================================

@router.post("/{user_id}/avatar")
async def upload_avatar(user_id: str, file: UploadFile = File(...)):
    print(f"\n[SETTINGS] POST /settings/{user_id}/avatar file={file.filename}")
    try:
        contents = await file.read()
    except Exception as e:
        print(f"[SETTINGS] avatar file read error: {e}")
        return {"success": False, "error": f"Failed to read file: {e}"}

    max_size = 5 * 1024 * 1024
    if len(contents) > max_size:
        return {"success": False, "error": "File too large. Max 5MB."}

    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename else "png"
    if ext not in ("png", "jpg", "jpeg", "gif", "webp"):
        return {"success": False, "error": "Invalid file type. Allowed: png, jpg, jpeg, gif, webp"}

    try:
        public_url = supabase_service.upload_avatar(user_id, contents, file.filename or "avatar.png")
        if not public_url:
            return {"success": False, "error": "Failed to upload avatar - storage returned empty"}
        updated = supabase_service.update_profile(user_id, {"avatar_url": public_url})
        if not updated:
            return {"success": False, "error": "Failed to update profile avatar_url"}
        print(f"[SETTINGS] avatar uploaded: {public_url}")
        return {"success": True, "avatar_url": public_url}
    except Exception as e:
        print(f"[SETTINGS] avatar upload ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# SESSION MANAGEMENT
# =====================================================

@router.get("/{user_id}/sessions")
def list_sessions(user_id: str):
    print(f"\n[SETTINGS] GET /settings/{user_id}/sessions")
    try:
        sessions = supabase_service.get_sessions(user_id)
        return {"success": True, "data": sessions}
    except Exception as e:
        print(f"[SETTINGS] GET sessions ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e), "data": []}


@router.delete("/{user_id}/sessions/{session_id}")
def delete_session(user_id: str, session_id: str):
    print(f"\n[SETTINGS] DELETE /settings/{user_id}/sessions/{session_id}")
    try:
        supabase_service.delete_session(session_id)
        return {"success": True, "message": "Session deleted"}
    except Exception as e:
        print(f"[SETTINGS] DELETE session ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}


@router.delete("/{user_id}/sessions")
def delete_all_sessions(user_id: str):
    print(f"\n[SETTINGS] DELETE /settings/{user_id}/sessions (all)")
    try:
        supabase_service.delete_all_sessions(user_id)
        return {"success": True, "message": "All sessions deleted"}
    except Exception as e:
        print(f"[SETTINGS] DELETE all sessions ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}

# =====================================================
# PASSWORD CHANGE
# =====================================================

@router.post("/{user_id}/change-password")
def change_password(user_id: str, data: dict = Body(...)):
    print(f"\n[SETTINGS] POST /settings/{user_id}/change-password")
    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")
    if not current_password or not new_password:
        return {"success": False, "error": "Current and new password required"}
    if len(new_password) < 6:
        return {"success": False, "error": "New password must be at least 6 characters"}
    try:
        supabase_service.client.auth.admin.update_user_by_id(user_id, {"password": new_password})
        print(f"[SETTINGS] password changed successfully for user={user_id}")
        return {"success": True, "message": "Password changed successfully"}
    except Exception as e:
        print(f"[SETTINGS] password change ERROR: {e}")
        traceback.print_exc()
        return {"success": False, "error": str(e)}
