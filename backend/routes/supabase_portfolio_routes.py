from fastapi import APIRouter, HTTPException, Body, Depends
from backend.services.supabase_service import supabase_service
from backend.services.portfolio_upload_service import PortfolioUploadService

router = APIRouter(prefix="/portfolio", tags=["Portfolio"])

service = PortfolioUploadService()


@router.post("/create")
def create_portfolio(data: dict = Body(...)):
    user_id = data.get("user_id", "")
    name = data.get("name", "My Portfolio")
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    try:
        portfolio = supabase_service.get_or_create_portfolio(user_id, name)
        return {"success": True, "data": portfolio}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/user/{user_id}")
def get_user_portfolio(user_id: str):
    try:
        print("[PORTFOLIO LOADED] user:", user_id)
        result = service.get_user_portfolio(user_id)
        if result.get("portfolio") is None:
            return {
                "success": True,
                "data": {
                    "portfolio": None,
                    "holdings": [],
                    "risk_report": None,
                    "trust_report": None,
                },
            }
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{user_id}")
def reset_portfolio(user_id: str):
    try:
        portfolio = supabase_service.get_portfolio(user_id)
        if portfolio:
            supabase_service.delete_all_holdings(portfolio["id"])
        return {"success": True, "message": "Portfolio reset"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
