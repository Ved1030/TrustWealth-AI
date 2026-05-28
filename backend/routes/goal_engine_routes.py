from fastapi import APIRouter, HTTPException
from typing import Optional

router = APIRouter(
    prefix="/goals",
    tags=["Goal Engine"]
)


@router.get("/overview")
def get_goal_overview():
    try:
        return {
            "success": True,
            "data": {
                "totalGoals": 4,
                "activeGoals": 3,
                "totalFutureWealthTarget": 78500000,
                "aiSuccessProbability": 82,
                "financialFreedomScore": 68,
                "monthlyInvestmentRequired": 58000,
                "goalRiskExposure": "medium",
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/forecast")
def get_goal_forecast(goal_id: str):
    try:
        return {
            "success": True,
            "data": {
                "completionDate": "Aug 2034",
                "health": "strong",
                "confidence": 76,
                "inflationAdjustedTarget": 7800000,
                "monthlySIPRequired": 12500,
                "riskExposure": "medium",
                "projectedCorpus": 52000000,
                "recommendation": "Increase SIP by ₹4K to accelerate timeline",
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/projection")
def get_goal_projection(goal_id: str):
    try:
        import math
        base_year = 2026
        data = []
        for i in range(31):
            year = base_year + i
            data.append({
                "year": year,
                "currentTrajectory": int(2000000 * math.pow(1.08, i)),
                "requiredTrajectory": int(min(50000000, 50000000 * i / 30)),
                "optimistic": int(2000000 * math.pow(1.14, i)),
                "realistic": int(2000000 * math.pow(1.10, i)),
                "pessimistic": int(2000000 * math.pow(1.06, i)),
                "inflationAdjusted": int(50000000 * math.pow(1.06, i) / math.pow(1.06, 30) * math.pow(1.06, i)),
            })
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/simulation")
def simulate_goal(goal_id: str, params: dict):
    try:
        monthly_sip = params.get("monthlySIP", 5000)
        risk_profile = params.get("riskProfile", "medium")
        expected_returns = params.get("expectedReturns", 10)
        duration = params.get("duration", 10)

        monthly_return = expected_returns / 100 / 12
        months = duration * 12
        future_corpus = 2000000 * (1 + monthly_return) ** months + monthly_sip * (((1 + monthly_return) ** months - 1) / monthly_return) * (1 + monthly_return)
        inflation_impact = 50000000 * (1.06 ** duration) - 50000000
        success_prob = min(99, max(1, int((future_corpus / (50000000 * (1.06 ** duration))) * 100)))
        projected_returns = max(0, int((future_corpus / (2000000 + monthly_sip * months)) ** (1 / duration) - 1) * 100)

        return {
            "success": True,
            "data": {
                "successProbability": success_prob,
                "completionYear": 2026 + duration if success_prob >= 100 else 2026 + int(duration * (50000000 / max(1, future_corpus))),
                "futureCorpus": int(future_corpus),
                "inflationImpact": int(inflation_impact),
                "projectedReturns": projected_returns,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/freedom-score")
def get_freedom_score():
    try:
        return {
            "success": True,
            "data": {
                "freedomAge": 47,
                "passiveIncome": 720000,
                "annualExpenses": 600000,
                "savingsRate": 35,
                "fiProgress": 42,
                "retirementReadiness": 38,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/stress-test")
def stress_test_goal(goal_id: str, body: dict):
    try:
        scenario = body.get("scenario", "market-crash")
        scenarios = {
            "market-crash": {"name": "Market Crash", "survivalProbability": 62, "delayImpact": "3 years delay projected", "requiredRecoverySIP": 8000},
            "inflation-spike": {"name": "Inflation Spike", "survivalProbability": 78, "delayImpact": "1 year delay projected", "requiredRecoverySIP": 3500},
            "salary-cut": {"name": "Salary Reduction", "survivalProbability": 85, "delayImpact": "Minimal impact", "requiredRecoverySIP": 2000},
            "emergency": {"name": "Emergency Expense", "survivalProbability": 71, "delayImpact": "2 years delay projected", "requiredRecoverySIP": 5000},
            "recession": {"name": "Recession", "survivalProbability": 45, "delayImpact": "5 years delay projected", "requiredRecoverySIP": 12000},
        }
        result = scenarios.get(scenario, scenarios["market-crash"])
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/portfolio-mapping")
def get_portfolio_mapping():
    try:
        return {
            "success": True,
            "data": [
                {
                    "goalId": "1",
                    "goalName": "Retirement Fund",
                    "fundedPercentage": 43,
                    "totalContribution": 21000000,
                    "mappedAssets": [
                        {"symbol": "RELIANCE", "quantity": 50, "value": 1250000, "allocation": 18},
                        {"symbol": "TCS", "quantity": 30, "value": 1180000, "allocation": 17},
                    ],
                },
                {
                    "goalId": "3",
                    "goalName": "Education Fund",
                    "fundedPercentage": 53,
                    "totalContribution": 8000000,
                    "mappedAssets": [
                        {"symbol": "HDFCBANK", "quantity": 40, "value": 720000, "allocation": 22},
                        {"symbol": "INFY", "quantity": 25, "value": 690000, "allocation": 21},
                    ],
                },
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ai-generate")
def ai_generate_goal(body: dict):
    try:
        prompt = body.get("prompt", "")
        return {
            "success": True,
            "data": {
                "name": "AI Generated Goal",
                "type": "retirement" if "retire" in prompt.lower() else "custom",
                "target": 50000000,
                "monthlySIP": 25000,
                "riskProfile": "medium",
                "duration": 20,
                "allocation": {"equity": 65, "debt": 20, "gold": 10, "liquid": 5},
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
