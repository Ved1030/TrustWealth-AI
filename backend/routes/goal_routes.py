from fastapi import APIRouter, HTTPException

from backend.services.goal_service import GoalService

router = APIRouter(
    prefix="/goal",
    tags=["Goal Based Portfolio"]
)

service = GoalService()


@router.post("/")
def generate_portfolio(
    investment_amount: float,
    goal_amount: float,
    years: int,
    risk_level: str
):

    try:

        result = service.generate_portfolio(
            investment_amount,
            goal_amount,
            years,
            risk_level
        )

        return {
            "success": True,
            "data": result
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
