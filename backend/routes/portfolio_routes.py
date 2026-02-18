from fastapi import APIRouter, HTTPException

from backend.services.portfolio_service import PortfolioService

router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio"]
)

service = PortfolioService()


@router.post("/")
def create_portfolio(
    user_id: int,
    total_value: float
):

    try:

        service.create_portfolio(
            user_id,
            total_value
        )

        return {
            "success": True,
            "message": "Portfolio created"
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.get("/{user_id}")
def get_portfolio(user_id: int):

    try:

        result = service.get_portfolio(user_id)

        return {
            "success": True,
            "data": result
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
