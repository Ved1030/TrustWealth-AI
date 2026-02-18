# backend/exceptions.py

from fastapi import Request
from fastapi.responses import JSONResponse

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("ExceptionHandler")


class TrustWealthException(Exception):

    def __init__(
        self,
        message: str,
        status_code: int = 400
    ):
        self.message = message
        self.status_code = status_code


async def trustwealth_exception_handler(
    request: Request,
    exc: TrustWealthException
):

    logger.error(
        f"TrustWealthException: {exc.message}"
    )

    return JSONResponse(

        status_code=exc.status_code,

        content={

            "success": False,

            "error": exc.message

        }
    )


async def generic_exception_handler(
    request: Request,
    exc: Exception
):

    logger.error(
        f"Unhandled exception: {str(exc)}"
    )

    return JSONResponse(

        status_code=500,

        content={

            "success": False,

            "error": "Internal server error"

        }
    )
