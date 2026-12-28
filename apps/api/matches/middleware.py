"""JWT authentication middleware for Django Channels WebSocket connections."""
from urllib.parse import parse_qs
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken


@database_sync_to_async
def _get_user_from_token(raw_token: str):
    User = get_user_model()
    try:
        token = AccessToken(raw_token)
        user_id = token.get("user_id")
        return User.objects.get(id=user_id)
    except (TokenError, User.DoesNotExist):
        return AnonymousUser()


class JWTQueryAuthMiddleware:
    """Reads ?token=<access_token> from WebSocket URL (docs/06-api-e-tempo-real.md)."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        params = parse_qs(query_string)
        tokens = params.get("token")
        if tokens:
            scope["user"] = await _get_user_from_token(tokens[0])
        else:
            scope["user"] = AnonymousUser()
        return await self.inner(scope, receive, send)
