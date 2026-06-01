from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Body
import json

from backend.services.portfolio_upload_service import PortfolioUploadService
from backend.services.supabase_service import supabase_service

router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio Upload"]
)

service = PortfolioUploadService()


@router.post("/upload")
async def upload_portfolio(
    user_id: str = Form(...),
    file: UploadFile = File(...),
):
    try:
        print("[PORTFOLIO UPLOAD] Started")
        content = await file.read()
        text = content.decode("utf-8")
        filename = file.filename or "unknown"
        file_type = "csv" if filename.endswith(".csv") else "xlsx"
        result = service.process_upload(user_id, filename, text, file_type, len(content))
        if not result.get("success"):
            return {"success": False, "errors": result.get("errors", [])}

        analysis = service.analyze_portfolio(user_id)
        print("[PORTFOLIO SAVED]")
        return {
            "success": True,
            "data": {
                "portfolio": result,
                "analysis": analysis,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/holdings")
async def upload_holdings(data: dict = Body(...)):
    user_id = data.get("user_id", "")
    holdings = data.get("holdings", [])
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    if not holdings:
        raise HTTPException(status_code=400, detail="holdings array is required")
    try:
        print("[PORTFOLIO UPLOAD] Started")
        result = service.process_manual_holdings(user_id, holdings)
        if not result.get("success"):
            return {"success": False, "errors": result.get("errors", [])}

        analysis = service.analyze_portfolio(user_id)
        print("[PORTFOLIO SAVED]")
        return {
            "success": True,
            "data": {
                "portfolio": result,
                "analysis": analysis,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/manual")
async def add_manual_holdings(data: dict = Body(...)):
    user_id = data.get("user_id", "")
    holdings = data.get("holdings", [])
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    if not holdings:
        raise HTTPException(status_code=400, detail="holdings array is required")
    try:
        print("[PORTFOLIO UPLOAD] Started")
        result = service.process_manual_holdings(user_id, holdings)
        if not result.get("success"):
            return {"success": False, "errors": result.get("errors", [])}

        analysis = service.analyze_portfolio(user_id)
        print("[PORTFOLIO SAVED]")
        return {
            "success": True,
            "data": {
                "portfolio": result,
                "analysis": analysis,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/holding/{holding_id}")
def update_holding(holding_id: str, data: dict = Body(...)):
    try:
        result = service.update_holding(holding_id, data)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/holding/{holding_id}")
def delete_holding(holding_id: str):
    try:
        service.delete_holding(holding_id)
        return {"success": True, "message": "Holding deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze/{user_id}")
def analyze_portfolio(user_id: str):
    try:
        print("[PORTFOLIO ANALYZE] Started for user:", user_id)
        result = service.analyze_portfolio(user_id)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/current")
def get_current_portfolio(user_id: str = ""):
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id query parameter is required")
    try:
        print("[PORTFOLIO LOADED] user:", user_id)
        result = service.get_user_portfolio(user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/holdings")
def get_holdings(portfolio_id: str = ""):
    if not portfolio_id:
        raise HTTPException(status_code=400, detail="portfolio_id query parameter is required")
    try:
        holdings = supabase_service.get_holdings(portfolio_id)
        return {"success": True, "data": holdings, "count": len(holdings)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/analysis")
def get_analysis(portfolio_id: str = ""):
    if not portfolio_id:
        raise HTTPException(status_code=400, detail="portfolio_id query parameter is required")
    try:
        risk_report = supabase_service.get_risk_report(portfolio_id)
        trust_report = supabase_service.get_trust_report(portfolio_id)
        return {
            "success": True,
            "data": {
                "risk_report": risk_report,
                "trust_report": trust_report,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/debug")
def debug_portfolio(user_id: str = ""):
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id query parameter is required")
    try:
        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        portfolio_count = 0
        holding_count = 0
        risk_reports = 0
        trust_reports = 0
        if portfolio:
            portfolio_id = portfolio["id"]
            holdings = supabase_service.get_holdings(portfolio_id)
            holding_count = len(holdings)
            risk = supabase_service.get_risk_report(portfolio_id)
            trust = supabase_service.get_trust_report(portfolio_id)
            portfolio_count = 1
            risk_reports = 1 if risk else 0
            trust_reports = 1 if trust else 0
        return {
            "user_id": user_id,
            "portfolio_count": portfolio_count,
            "holding_count": holding_count,
            "risk_reports": risk_reports,
            "trust_reports": trust_reports,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
