from fastapi import APIRouter, HTTPException, Body
from backend.services.supabase_service import supabase_service

router = APIRouter(prefix="/holdings", tags=["Holdings"])


def _validate_holding(data: dict) -> list:
    errors = []
    if not data.get("symbol", "").strip():
        errors.append("symbol is required")
    if not data.get("quantity"):
        errors.append("quantity is required")
    else:
        try:
            if float(data["quantity"]) <= 0:
                errors.append("quantity must be greater than 0")
        except (ValueError, TypeError):
            errors.append("quantity must be a valid number")
    if not data.get("avg_price"):
        errors.append("avg_price is required")
    else:
        try:
            if float(data["avg_price"]) <= 0:
                errors.append("avg_price must be greater than 0")
        except (ValueError, TypeError):
            errors.append("avg_price must be a valid number")
    return errors


@router.get("/{portfolio_id}")
def list_holdings(portfolio_id: str):
    holdings = supabase_service.get_holdings(portfolio_id)
    return {"success": True, "data": holdings, "count": len(holdings)}


@router.post("/{portfolio_id}")
def add_holding(portfolio_id: str, data: dict = Body(...)):
    user_id = data.get("user_id", "")
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    errors = _validate_holding(data)
    if errors:
        raise HTTPException(status_code=400, detail="; ".join(errors))
    result = supabase_service.add_holding(user_id, portfolio_id, data)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to add holding")
    supabase_service.update_portfolio_totals(portfolio_id)
    return {"success": True, "data": result}


@router.post("/batch/{portfolio_id}")
def add_holdings_batch(portfolio_id: str, data: dict = Body(...)):
    user_id = data.get("user_id", "")
    holdings = data.get("holdings", [])
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    if not holdings:
        raise HTTPException(status_code=400, detail="holdings array is required")
    all_errors = []
    valid = []
    for i, h in enumerate(holdings):
        errs = _validate_holding(h)
        if errs:
            all_errors.append({"row": i + 1, "errors": errs})
        else:
            valid.append(h)
    if not valid:
        raise HTTPException(status_code=400, detail=f"No valid holdings. Errors: {all_errors}")
    results = supabase_service.add_holdings_batch(user_id, portfolio_id, valid)
    supabase_service.update_portfolio_totals(portfolio_id)
    return {"success": True, "data": results, "count": len(results), "warnings": all_errors if all_errors else None}


@router.put("/{holding_id}")
def update_holding(holding_id: str, data: dict = Body(...)):
    result = supabase_service.update_holding(holding_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Holding not found")
    return {"success": True, "data": result}


@router.delete("/{holding_id}")
def delete_holding(holding_id: str):
    result = supabase_service.delete_holding(holding_id)
    if not result:
        raise HTTPException(status_code=404, detail="Holding not found")
    return {"success": True, "message": "Holding deleted"}
