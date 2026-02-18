from fastapi import APIRouter, HTTPException

from backend.services.sentiment_service import SentimentService

router = APIRouter(
    prefix="/sentiment",
    tags=["Sentiment"]
)

service = SentimentService()


@router.get("/{symbol}")
def analyze_sentiment(symbol: str):

    try:

        result = service.analyze_symbol(symbol)

        return {
            "success": True,
            "data": result
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
