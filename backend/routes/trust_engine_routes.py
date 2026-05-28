from fastapi import APIRouter, Query
from typing import Optional

router = APIRouter(prefix="/trust", tags=["Trust Engine"])


@router.get("/score")
def get_trust_score(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {
            "overall": 82, "grade": "trusted", "confidence": 88, "trend": 5,
            "classification": "Institutional Grade",
        }
    }


@router.get("/pillars")
def get_trust_pillars(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": [
            {"name": "Financial Strength", "score": 85, "trend": "up", "explanation": "Strong balance sheet with low debt-to-equity", "aiReasoning": "Consistent revenue growth and healthy margins"},
            {"name": "Governance Trust", "score": 78, "trend": "up", "explanation": "High board independence and transparency", "aiReasoning": "Regular board meetings and clear reporting"},
            {"name": "Earnings Reliability", "score": 72, "trend": "stable", "explanation": "Stable earnings with minor quarterly variations", "aiReasoning": "Earnings beat estimates 6/8 quarters"},
            {"name": "Market Stability", "score": 68, "trend": "down", "explanation": "Moderate volatility exposure", "aiReasoning": "Beta of 1.2 with sector correlation"},
            {"name": "Institutional Confidence", "score": 80, "trend": "up", "explanation": "Rising FII and DII participation", "aiReasoning": "Institutional holding up 3% this quarter"},
            {"name": "AI Confidence", "score": 88, "trend": "up", "explanation": "High AI model confidence in trust assessment", "aiReasoning": "All trust indicators aligned positively"},
            {"name": "Transparency", "score": 75, "trend": "stable", "explanation": "Good disclosure practices and audit quality", "aiReasoning": "Timely filing of quarterly results"},
            {"name": "Crisis Resistance", "score": 70, "trend": "up", "explanation": "Strong liquidity buffers and low leverage", "aiReasoning": "Debt-to-equity below industry average"},
        ]
    }


@router.get("/timeline")
def get_trust_timeline(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": [
            {"date": "Jan 2025", "score": 72, "event": "Initial assessment"},
            {"date": "Mar 2025", "score": 75, "event": "Debt reduced"},
            {"date": "Jun 2025", "score": 73, "event": "Market volatility spike"},
            {"date": "Sep 2025", "score": 78, "event": "Earnings quality improved"},
            {"date": "Dec 2025", "score": 80, "event": "Governance upgrade"},
            {"date": "Mar 2026", "score": 82, "event": "Institutional buying increased"},
        ]
    }


@router.get("/redflags")
def get_red_flags(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": [
            {"id": "rf1", "type": "Accounting Irregularity", "description": "Revenue recognition pattern deviates from industry norms by 12%", "severity": "medium", "aiConfidence": 82, "impact": 8},
            {"id": "rf2", "type": "Abnormal Volatility", "description": "30-day volatility spike of 18% above historical average", "severity": "low", "aiConfidence": 65, "impact": 4},
            {"id": "rf3", "type": "Insider Selling", "description": "Promoter entity sold 2.1% stake over last 3 months", "severity": "high", "aiConfidence": 91, "impact": 14},
            {"id": "rf4", "type": "Debt Spike", "description": "Long-term debt increased 25% in last quarter", "severity": "medium", "aiConfidence": 88, "impact": 10},
        ]
    }


@router.get("/explanation")
def get_trust_explanation(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": [
            {"reason": "Institutional buying increased by 3.2% this quarter", "type": "positive", "impact": 5},
            {"reason": "Cash flow from operations improved 18% year-over-year", "type": "positive", "impact": 4},
            {"reason": "Governance quality upgraded by rating agency", "type": "positive", "impact": 3},
            {"reason": "Q3 earnings missed estimates by 2%, within tolerance", "type": "neutral", "impact": -1},
        ]
    }


@router.get("/institutional")
def get_institutional_confidence(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {"fiiActivity": 3.2, "diiActivity": 1.8, "promoterHoldingChange": -0.5, "institutionalAccumulation": 2.5, "smartMoneyConfidence": 76}
    }


@router.get("/heatmap")
def get_trust_heatmap():
    return {
        "success": True,
        "data": [
            {"sector": "Banking", "companies": [{"name": "HDFCBANK", "trustScore": 85, "grade": "elite"}, {"name": "ICICIBANK", "trustScore": 78, "grade": "trusted"}, {"name": "AXISBANK", "trustScore": 72, "grade": "trusted"}]},
            {"sector": "IT Services", "companies": [{"name": "TCS", "trustScore": 88, "grade": "elite"}, {"name": "INFY", "trustScore": 82, "grade": "trusted"}, {"name": "WIPRO", "trustScore": 70, "grade": "moderate"}]},
            {"sector": "Energy", "companies": [{"name": "RELIANCE", "trustScore": 76, "grade": "trusted"}, {"name": "ONGC", "trustScore": 74, "grade": "trusted"}, {"name": "BPCL", "trustScore": 65, "grade": "moderate"}]},
            {"sector": "Pharma", "companies": [{"name": "SUNPHARMA", "trustScore": 62, "grade": "moderate"}, {"name": "DRREDDY", "trustScore": 58, "grade": "moderate"}]},
        ]
    }


@router.get("/manipulation")
def get_manipulation_risk(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {
            "probability": "low",
            "factors": ["No unusual volume patterns detected", "Price movement correlates with sector", "Normal bid-ask spread", "Order flow appears organic"],
            "aiConfidence": 86,
        }
    }


@router.get("/reliability")
def get_reliability(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {"fiveYearConsistency": 82, "earningsStability": 75, "dividendConsistency": 90, "businessSurvivability": 78, "longTermStrength": 80}
    }


@router.get("/forecast")
def get_trust_forecast(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {"currentScore": 82, "forecast6Months": 84, "forecast1Year": 79, "trend": "improving"}
    }


@router.get("/portfolio")
def get_portfolio_trust():
    return {
        "success": True,
        "data": {
            "overallScore": 72,
            "weakestHoldings": [{"symbol": "WIPRO", "trustScore": 58, "issue": "Earnings volatility"}, {"symbol": "BPCL", "trustScore": 55, "issue": "Debt increase"}],
            "riskyExposure": 15,
            "concentrationRisks": ["40% in IT sector", "Single stock >8% weight"],
        }
    }


@router.get("/audit-feed")
def get_audit_feed():
    import datetime
    now = datetime.datetime.utcnow()
    return {
        "success": True,
        "data": [
            {"id": "a1", "type": "upgrade", "message": "Debt-to-equity improved to 0.45 - trust score +3", "timestamp": (now - datetime.timedelta(hours=1)).isoformat(), "severity": "low"},
            {"id": "a2", "type": "alert", "message": "Insider selling detected - promoter sold 0.8% stake", "timestamp": (now - datetime.timedelta(hours=2)).isoformat(), "severity": "medium"},
            {"id": "a3", "type": "change", "message": "Earnings volatility increased 5% - monitoring triggered", "timestamp": (now - datetime.timedelta(hours=4)).isoformat(), "severity": "low"},
            {"id": "a4", "type": "downgrade", "message": "Sector concentration risk exceeded 35% threshold", "timestamp": (now - datetime.timedelta(hours=8)).isoformat(), "severity": "medium"},
            {"id": "a5", "type": "upgrade", "message": "Institutional confidence score improved to 76/100", "timestamp": (now - datetime.timedelta(hours=16)).isoformat(), "severity": "low"},
        ]
    }


@router.post("/simulate")
def simulate_trust_score(params: dict):
    debt = params.get("debt", 40)
    volatility = params.get("volatility", 25)
    earnings_growth = params.get("earningsGrowth", 12)
    promoter_holdings = params.get("promoterHoldings", 55)
    trust_score = max(0, min(100, int(50 - (debt / 200) * 15 + (15 if volatility < 20 else 5 if volatility < 40 else -15) + (earnings_growth / 10) * 8 + (promoter_holdings / 100) * 20)))
    reliability = max(0, min(100, int(trust_score * 0.85 + 10)))
    risk_level = "Low" if trust_score >= 70 else "Medium" if trust_score >= 40 else "High"
    return {"success": True, "data": {"trustScore": trust_score, "reliability": reliability, "riskLevel": risk_level}}


@router.get("/crisis-survival")
def get_crisis_survival(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {"recessionSurvivability": 82, "crashResistance": 74, "bankruptcyRisk": 12, "financialEndurance": 78}
    }


@router.get("/esg")
def get_esg_score(symbol: Optional[str] = Query(None)):
    return {
        "success": True,
        "data": {"overall": 74, "environment": 68, "social": 72, "governance": 82, "sustainability": 70}
    }
