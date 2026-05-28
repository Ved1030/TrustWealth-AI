from fastapi import APIRouter, HTTPException, Body
from database.db import db
from database import queries

router = APIRouter(prefix="/auth", tags=["Auth"])

def get_or_create_user(email: str, name: str = "User") -> dict:
    user = db.fetch_one(queries.GET_USER_BY_EMAIL, (email,))
    if user:
        return dict(user)
    db.execute(queries.INSERT_USER, (name, email, "moderate", "growth"))
    user = db.fetch_one(queries.GET_USER_BY_EMAIL, (email,))
    return dict(user) if user else {"id": 1, "name": name, "email": email}


@router.post("/register")
def register(data: dict = Body({"name": "User", "email": "user@trustwealth.ai"})):
    name = data.get("name", "User")
    email = data.get("email", "user@trustwealth.ai")
    user = get_or_create_user(email, name)
    return {
        "access_token": "test_token",
        "user_id": user.get("id", 1),
        "name": user.get("name", name),
        "email": user.get("email", email),
    }


@router.post("/login")
def login(data: dict = Body({"email": "user@trustwealth.ai"})):
    email = data.get("email", "user@trustwealth.ai")
    user = db.fetch_one(queries.GET_USER_BY_EMAIL, (email,))
    if not user:
        user = get_or_create_user(email)
    user = dict(user)
    return {
        "access_token": "test_token",
        "user_id": user.get("id", 1),
        "name": user.get("name", "User"),
        "email": user.get("email", email),
    }


@router.get("/me")
def get_me():
    user = db.fetch_one(queries.GET_USER_BY_ID, (1,))
    if not user:
        return {"id": 1, "name": "User", "email": "user@trustwealth.ai", "risk_tolerance": "moderate", "investment_goal": "growth"}
    return dict(user)


@router.post("/me")
def update_me(data: dict = Body({})):
    name = data.get("name", "User")
    risk_tolerance = data.get("risk_tolerance", "moderate")
    investment_goal = data.get("investment_goal", "growth")
    db.execute(queries.UPDATE_USER_PROFILE, (name, risk_tolerance, investment_goal, 1))
    return {"success": True, "message": "Profile updated"}
