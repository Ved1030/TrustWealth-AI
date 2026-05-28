from fastapi import APIRouter, HTTPException, UploadFile, File, Form
import json

from backend.services.portfolio_upload_service import PortfolioUploadService

router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio Upload"]
)

service = PortfolioUploadService()


@router.post("/upload")
async def upload_portfolio(
    user_id: int = Form(...),
    file: UploadFile = File(...),
):
    try:
        content = await file.read()
        text = content.decode("utf-8")
        filename = file.filename or "unknown"
        file_type = "csv" if filename.endswith(".csv") else "xlsx"
        result = service.process_upload(user_id, filename, text, file_type, len(content))
        if not result.get("success"):
            return {"success": False, "errors": result.get("errors", [])}

        analysis = service.analyze_portfolio(user_id)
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
def add_manual_holdings(user_id: int, holdings: str = Form(...)):
    try:
        parsed = json.loads(holdings)
        result = service.process_manual_holdings(user_id, parsed)
        if not result.get("success"):
            return {"success": False, "errors": result.get("errors", [])}

        analysis = service.analyze_portfolio(user_id)
        return {
            "success": True,
            "data": {
                "portfolio": result,
                "analysis": analysis,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/user/{user_id}")
def get_user_portfolio(user_id: int):
    try:
        result = service.get_user_portfolio(user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/holding/{holding_id}")
def update_holding(holding_id: int, symbol: str = Form(...), quantity: float = Form(...), avg_price: float = Form(...), sector: str = Form(""), notes: str = Form("")):
    try:
        data = {"symbol": symbol, "quantity": quantity, "avg_price": avg_price, "sector": sector, "notes": notes}
        result = service.update_holding(holding_id, data)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/holding/{holding_id}")
def delete_holding(holding_id: int):
    try:
        service.delete_holding(holding_id)
        return {"success": True, "message": "Holding deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/analyze/{user_id}")
def analyze_portfolio(user_id: int):
    try:
        result = service.analyze_portfolio(user_id)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
