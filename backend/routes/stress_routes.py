from fastapi import APIRouter, HTTPException

from backend.services.stress_service import StressService

router = APIRouter(
    prefix="/stress",
    tags=["Stress Testing"]
)

service = StressService()


@router.post("/")
def stress_test(
    portfolio_value: float,
    crash_percent: float
):

    try:

        result = service.simulate(
            portfolio_value,
            crash_percent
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
