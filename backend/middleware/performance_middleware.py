# backend/middleware/performance_middleware.py

import time

from starlette.middleware.base import BaseHTTPMiddleware


class PerformanceMiddleware(BaseHTTPMiddleware):

    async def dispatch(
        self,
        request,
        call_next
    ):

        start = time.time()

        response = await call_next(request)

        duration = time.time() - start

        response.headers["X-Process-Time"] = str(duration)

        return response
