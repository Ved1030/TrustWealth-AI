# backend/middleware/error_handler.py

from starlette.middleware.base import BaseHTTPMiddleware

from fastapi.responses import JSONResponse

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("MiddlewareError")


class ErrorHandlerMiddleware(BaseHTTPMiddleware):

    async def dispatch(
        self,
        request,
        call_next
    ):

        try:

            response = await call_next(request)

            return response

        except Exception as e:

            logger.error(str(e))

            return JSONResponse(

                status_code=500,

                content={
                    "success": False,
                    "error": "Middleware error"
                }
            )
