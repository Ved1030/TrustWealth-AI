# backend/middleware/logging_middleware.py

import time

from starlette.middleware.base import BaseHTTPMiddleware

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("RequestLogger")


class LoggingMiddleware(BaseHTTPMiddleware):

    async def dispatch(
        self,
        request,
        call_next
    ):

        start_time = time.time()

        response = await call_next(request)

        duration = time.time() - start_time

        logger.info(

            f"{request.method} "
            f"{request.url.path} "
            f"Status: {response.status_code} "
            f"Time: {duration:.3f}s"

        )

        return response
