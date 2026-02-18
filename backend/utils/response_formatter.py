from datetime import datetime
from typing import Any, Optional


def success_response(
    message: str,
    data: Optional[Any] = None
) -> dict:

    return {
        "status": "success",
        "message": message,
        "data": data,
        "timestamp": datetime.utcnow().isoformat()
    }


def error_response(
    message: str,
    error: Optional[Any] = None
) -> dict:

    return {
        "status": "error",
        "message": message,
        "error": error,
        "timestamp": datetime.utcnow().isoformat()
    }


def validation_error_response(errors: Any) -> dict:

    return {
        "status": "fail",
        "message": "Validation error",
        "errors": errors,
        "timestamp": datetime.utcnow().isoformat()
    }
