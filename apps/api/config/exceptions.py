"""Custom DRF exception handler matching docs/06-api-e-tempo-real.md."""
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

STATUS_ERROR_CODES = {
    status.HTTP_400_BAD_REQUEST: "BAD_REQUEST",
    status.HTTP_401_UNAUTHORIZED: "UNAUTHORIZED",
    status.HTTP_403_FORBIDDEN: "FORBIDDEN",
    status.HTTP_404_NOT_FOUND: "NOT_FOUND",
    status.HTTP_409_CONFLICT: "CONFLICT",
    status.HTTP_429_TOO_MANY_REQUESTS: "RATE_LIMITED",
}


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return Response(
            {
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "Ocorreu um erro interno no servidor.",
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = STATUS_ERROR_CODES.get(response.status_code, "API_ERROR")
    message = _extract_message(response.data)

    if isinstance(response.data, dict) and "error" in response.data:
        return response

    response.data = {
        "error": {
            "code": code,
            "message": message,
        }
    }
    return response


def _extract_message(data) -> str:
    if isinstance(data, dict):
        if "detail" in data:
            return str(data["detail"])
        parts = []
        for field, value in data.items():
            if isinstance(value, list) and value:
                parts.append(f"{field}: {value[0]}")
            else:
                parts.append(f"{field}: {value}")
        if parts:
            return "; ".join(parts)
    if isinstance(data, list) and data:
        return str(data[0])
    return str(data)
