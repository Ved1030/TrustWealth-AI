"""
Watchlist AI Routes — AI-powered watchlist intelligence endpoints.

Endpoints:
- GET  /watchlist/{user_id}                   — Get watchlist with AI scores
- POST /watchlist/                            — Add watchlist item
- DELETE /watchlist/{item_id}                 — Remove watchlist item
- GET  /watchlist/{user_id}/intelligence      — Full AI analysis for all stocks
- GET  /watchlist/{user_id}/intelligence/{symbol} — Single stock AI analysis
- POST /watchlist/{user_id}/simulate          — What-if portfolio impact simulation
- GET  /watchlist/{user_id}/alerts            — AI-generated alerts
- GET  /watchlist/{user_id}/opportunities     — Ranked opportunity board
- GET  /watchlist/{user_id}/compare           — Compare two stocks
- GET  /watchlist/{user_id}/alternatives/{symbol} — Better alternatives
- GET  /watchlist/{user_id}/health            — Watchlist health score
- POST /watchlist/action                      — Log user action
"""

import logging
from fastapi import APIRouter, HTTPException, Query, Body
from typing import Optional

from backend.services.supabase_service import supabase_service
from backend.services.local_watchlist_storage import local_watchlist
from backend.services.watchlist_intelligence_engine import (
    watchlist_intelligence_engine,
)

logger = logging.getLogger("WatchlistRoutes")

router = APIRouter(prefix="/watchlist", tags=["Watchlist"])


# =====================================================
# CRUD OPERATIONS
# =====================================================

@router.get("/{user_id}")
def get_watchlist(user_id: str):
    """Get watchlist with live AI scores for each stock."""
    # Try Supabase first (only if UUID), fall back to local SQLite
    is_uuid = len(user_id) == 36 and user_id.count("-") == 4
    items = None
    if supabase_service.is_available and is_uuid:
        try:
            items = supabase_service.get_watchlist(user_id)
        except Exception:
            items = None
    if items is None:
        items = local_watchlist.get_watchlist(user_id)

    if not items:
        return {"success": True, "data": [], "count": 0}

    # Compute AI scores in parallel
    try:
        scores = watchlist_intelligence_engine.compute_all_scores(user_id)
    except Exception as e:
        logger.error(f"[WATCHLIST] Score computation failed: {e}")
        scores = {}

    enriched = []
    for item in items:
        symbol = item.get("symbol", "")
        score = scores.get(symbol)
        enriched.append({
            "id": item.get("id", ""),
            "symbol": symbol,
            "company_name": item.get("company_name", ""),
            "added_at": item.get("added_at", ""),
            "ai_score": score.ai_score if score else None,
            "portfolio_fit_score": score.portfolio_fit_score if score else None,
            "recommendation": score.recommendation if score else None,
            "current_price": score.current_price if score else None,
            "change_percent": score.change_percent if score else None,
            "risk_score": score.risk_score if score else None,
            "confidence": score.confidence_score if score else None,
        })

    return {"success": True, "data": enriched, "count": len(enriched)}


@router.post("/")
def add_watchlist_item(data: dict = Body(...)):
    user_id = data.get("user_id", "")
    symbol = data.get("symbol", "")
    if not user_id or not symbol:
        raise HTTPException(status_code=400, detail="user_id and symbol are required")
    company_name = data.get("company_name", "")

    # Try Supabase first (only if user_id looks like a UUID)
    is_uuid = len(user_id) == 36 and user_id.count("-") == 4
    if supabase_service.is_available and is_uuid:
        try:
            result = supabase_service.add_watchlist_item(user_id, symbol, company_name)
            if result:
                supabase_service.log_watchlist_activity(user_id, symbol, "added", {"company_name": company_name})
                return {"success": True, "data": result}
        except Exception as e:
            logger.warning(f"[WATCHLIST] Supabase add failed, falling back to local: {e}")

    # Fall back to local SQLite (works with any user_id format)
    result = local_watchlist.add_watchlist_item(user_id, symbol, company_name)
    if result:
        local_watchlist.log_activity(user_id, symbol, "added", {"company_name": company_name})
        return {"success": True, "data": result}

    raise HTTPException(status_code=500, detail="Failed to add watchlist item. Check server logs.")


@router.delete("/{item_id}")
def remove_watchlist_item(item_id: str):
    # Try Supabase first (UUID check for item IDs too), fall back to local SQLite
    is_uuid = len(item_id) == 36 and item_id.count("-") == 4
    result = False
    if supabase_service.is_available and is_uuid:
        try:
            result = supabase_service.remove_watchlist_item(item_id)
        except Exception:
            result = False
    if not result:
        result = local_watchlist.remove_watchlist_item(item_id)

    if result:
        return {"success": True, "message": "Item removed"}
    raise HTTPException(status_code=404, detail="Watchlist item not found")


# =====================================================
# AI INTELLIGENCE
# =====================================================

@router.get("/{user_id}/intelligence")
def get_watchlist_intelligence(user_id: str):
    """Get full AI analysis for all watchlist stocks."""
    scores = watchlist_intelligence_engine.compute_all_scores(user_id)
    data = {}
    for symbol, score in scores.items():
        data[symbol] = {
            "symbol": score.symbol,
            "company_name": score.company_name,
            "current_price": score.current_price,
            "change_percent": score.change_percent,
            "ai_score": score.ai_score,
            "confidence_score": score.confidence_score,
            "portfolio_fit_score": score.portfolio_fit_score,
            "performance_score": score.performance_score,
            "expected_upside": score.expected_upside,
            "risk_score": score.risk_score,
            "valuation_score": score.valuation_score,
            "growth_score": score.growth_score,
            "momentum_score": score.momentum_score,
            "sentiment_score": score.sentiment_score,
            "recommendation": score.recommendation,
            "recommendation_reason": score.recommendation_reason,
            "why_this_stock": score.why_this_stock,
            "why_not_reasons": score.why_not_reasons,
            "buy_zone_low": score.buy_zone_low,
            "buy_zone_high": score.buy_zone_high,
            "fair_value": score.fair_value,
            "risk_reward_ratio": score.risk_reward_ratio,
            "support": score.support,
            "resistance": score.resistance,
            "sector": score.sector,
            "industry": score.industry,
            "market_cap": score.market_cap,
            "pe_ratio": score.pe_ratio,
        }
    return {"success": True, "data": data, "count": len(data)}


@router.get("/{user_id}/intelligence/{symbol}")
def get_stock_intelligence(user_id: str, symbol: str):
    """Get AI analysis for a single watchlist stock."""
    score = watchlist_intelligence_engine.compute_stock_score(user_id, symbol)
    return {
        "success": True,
        "data": {
            "symbol": score.symbol,
            "company_name": score.company_name,
            "current_price": score.current_price,
            "change_percent": score.change_percent,
            "ai_score": score.ai_score,
            "confidence_score": score.confidence_score,
            "portfolio_fit_score": score.portfolio_fit_score,
            "performance_score": score.performance_score,
            "expected_upside": score.expected_upside,
            "risk_score": score.risk_score,
            "valuation_score": score.valuation_score,
            "growth_score": score.growth_score,
            "momentum_score": score.momentum_score,
            "sentiment_score": score.sentiment_score,
            "recommendation": score.recommendation,
            "recommendation_reason": score.recommendation_reason,
            "why_this_stock": score.why_this_stock,
            "why_not_reasons": score.why_not_reasons,
            "buy_zone_low": score.buy_zone_low,
            "buy_zone_high": score.buy_zone_high,
            "fair_value": score.fair_value,
            "risk_reward_ratio": score.risk_reward_ratio,
            "support": score.support,
            "resistance": score.resistance,
            "sector": score.sector,
            "industry": score.industry,
            "market_cap": score.market_cap,
            "pe_ratio": score.pe_ratio,
        },
    }


# =====================================================
# PORTFOLIO IMPACT SIMULATOR
# =====================================================

@router.post("/{user_id}/simulate")
def simulate_impact(user_id: str, data: dict = Body(...)):
    """Simulate the impact of buying a stock at a given amount."""
    symbol = data.get("symbol", "")
    amount = float(data.get("amount", 0))
    if not symbol or amount <= 0:
        raise HTTPException(status_code=400, detail="symbol and positive amount are required")

    impact = watchlist_intelligence_engine.compute_portfolio_impact(user_id, symbol, amount)
    return {
        "success": True,
        "data": {
            "investment_amount": impact.investment_amount,
            "current_diversification": impact.current_diversification,
            "new_diversification": impact.new_diversification,
            "current_risk": impact.current_risk,
            "new_risk": impact.new_risk,
            "current_goal_probability": impact.current_goal_probability,
            "new_goal_probability": impact.new_goal_probability,
            "current_sector_exposure": impact.current_sector_exposure,
            "new_sector_exposure": impact.new_sector_exposure,
            "current_return": impact.current_return,
            "new_return": impact.new_return,
            "goal_impacts": impact.goal_impacts,
        },
    }


# =====================================================
# AI ALERTS
# =====================================================

@router.get("/{user_id}/alerts")
def get_alerts(user_id: str):
    """Get AI-generated alerts for watchlist stocks."""
    alerts = watchlist_intelligence_engine.generate_alerts(user_id)
    return {
        "success": True,
        "data": [
            {
                "symbol": a.symbol,
                "alert_type": a.alert_type,
                "title": a.title,
                "message": a.message,
                "severity": a.severity,
            }
            for a in alerts
        ],
        "count": len(alerts),
    }


# =====================================================
# OPPORTUNITY RANKING
# =====================================================

@router.get("/{user_id}/opportunities")
def get_opportunities(user_id: str):
    """Get ranked opportunity board sorted by AI Score."""
    opportunities = watchlist_intelligence_engine.get_opportunity_ranking(user_id)
    return {
        "success": True,
        "data": [
            {
                "rank": i + 1,
                "symbol": o.symbol,
                "company_name": o.company_name,
                "ai_score": o.ai_score,
                "portfolio_fit": o.portfolio_fit,
                "expected_upside": o.expected_upside,
                "confidence": o.confidence,
                "recommendation": o.recommendation,
                "goal_impact": o.goal_impact,
                "why_recommended": o.why_recommended,
            }
            for i, o in enumerate(opportunities)
        ],
        "count": len(opportunities),
    }


# =====================================================
# STOCK COMPARISON
# =====================================================

@router.get("/{user_id}/compare")
def compare_stocks(
    user_id: str,
    stock_a: str = Query(..., description="First stock symbol"),
    stock_b: str = Query(..., description="Second stock symbol"),
):
    """Compare two stocks head-to-head."""
    comparison = watchlist_intelligence_engine.compare_stocks(user_id, stock_a.upper(), stock_b.upper())
    return {
        "success": True,
        "data": {
            "stock_a": comparison.stock_a,
            "stock_b": comparison.stock_b,
            "winner": comparison.winner,
            "valuation_winner": comparison.valuation_winner,
            "growth_winner": comparison.growth_winner,
            "momentum_winner": comparison.momentum_winner,
            "risk_winner": comparison.risk_winner,
            "sentiment_winner": comparison.sentiment_winner,
            "portfolio_fit_winner": comparison.portfolio_fit_winner,
            "overall_reason": comparison.overall_reason,
        },
    }


# =====================================================
# ALTERNATIVES
# =====================================================

@router.get("/{user_id}/alternatives/{symbol}")
def get_alternatives(user_id: str, symbol: str):
    """Get better alternative stocks for a poorly-fitting stock."""
    alternatives = watchlist_intelligence_engine.get_alternatives(user_id, symbol.upper())
    return {"success": True, "data": alternatives, "count": len(alternatives)}


# =====================================================
# WATCHLIST HEALTH SCORE
# =====================================================

@router.get("/{user_id}/health")
def get_watchlist_health(user_id: str):
    """Compute overall watchlist health score (0-100)."""
    scores = watchlist_intelligence_engine.compute_all_scores(user_id)
    watchlist = supabase_service.get_watchlist(user_id)

    if not scores:
        return {"success": True, "data": {"health_score": 0, "total_stocks": 0, "breakdown": {}}}

    avg_ai = sum(s.ai_score for s in scores.values()) / len(scores)
    avg_fit = sum(s.portfolio_fit_score for s in scores.values()) / len(scores)
    avg_risk = sum(s.risk_score for s in scores.values()) / len(scores)
    buy_count = sum(1 for s in scores.values() if s.recommendation in ("BUY", "STRONG_BUY"))
    high_risk_count = sum(1 for s in scores.values() if s.risk_score > 60)

    health = round(avg_ai * 0.4 + avg_fit * 0.3 + (100 - avg_risk) * 0.3, 1)

    return {
        "success": True,
        "data": {
            "health_score": health,
            "total_stocks": len(watchlist),
            "buy_opportunities": buy_count,
            "high_risk_stocks": high_risk_count,
            "avg_ai_score": round(avg_ai, 1),
            "avg_portfolio_fit": round(avg_fit, 1),
            "avg_risk_score": round(avg_risk, 1),
            "breakdown": {
                "ai_score_contribution": round(avg_ai * 0.4, 1),
                "fit_contribution": round(avg_fit * 0.3, 1),
                "risk_contribution": round((100 - avg_risk) * 0.3, 1),
            },
        },
    }


# =====================================================
# USER ACTION LOGGING
# =====================================================

@router.post("/action")
def log_action(data: dict = Body(...)):
    """Log a user action on the watchlist."""
    user_id = data.get("user_id", "")
    symbol = data.get("symbol", "")
    action_type = data.get("action_type", "")
    if not user_id or not symbol or not action_type:
        raise HTTPException(status_code=400, detail="user_id, symbol, and action_type are required")
    metadata = data.get("metadata", {})

    if supabase_service.is_available:
        supabase_service.log_watchlist_activity(user_id, symbol, action_type, metadata)
    else:
        local_watchlist.log_activity(user_id, symbol, action_type, metadata)

    return {"success": True, "message": "Action logged"}
