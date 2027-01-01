from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Match, Round
from .serializers import CreateRoomSerializer, SubmitHandSerializer
from .service import (
    MatchRuleError,
    create_room,
    join_room,
    leave_room,
    serialize_room_state,
    submit_hand,
)


def _rule_error_response(exc: MatchRuleError, http_status: int = status.HTTP_400_BAD_REQUEST) -> Response:
    return Response(
        {"error": {"code": exc.code, "message": exc.message}},
        status=http_status,
    )


class CreateRoomView(APIView):
    def post(self, request):
        serializer = CreateRoomSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            match = create_room(request.user, mode=serializer.validated_data["mode"])
        except MatchRuleError as exc:
            return _rule_error_response(exc)
        return Response(
            serialize_room_state(match, viewer_user_id=request.user.id),
            status=status.HTTP_201_CREATED,
        )


class RoomDetailView(APIView):
    def get(self, request, code: str):
        match = get_object_or_404(Match, room_code=code.upper())
        return Response(serialize_room_state(match, viewer_user_id=request.user.id))


class JoinRoomView(APIView):
    def post(self, request, code: str):
        match = get_object_or_404(Match, room_code=code.upper())
        try:
            join_room(match, request.user)
        except MatchRuleError as exc:
            code_status = (
                status.HTTP_409_CONFLICT
                if exc.code in {"ROOM_FULL", "ROOM_ALREADY_STARTED"}
                else status.HTTP_400_BAD_REQUEST
            )
            return _rule_error_response(exc, code_status)
        return Response(serialize_room_state(match, viewer_user_id=request.user.id))


class SubmitHandView(APIView):
    def post(self, request, code: str):
        match = get_object_or_404(Match, room_code=code.upper())
        serializer = SubmitHandSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            submit_hand(match, request.user, serializer.validated_data["entity_ids"])
        except MatchRuleError as exc:
            return _rule_error_response(exc)
        return Response(serialize_room_state(match, viewer_user_id=request.user.id))


class LeaveRoomView(APIView):
    def post(self, request, code: str):
        match = get_object_or_404(Match, room_code=code.upper())
        try:
            leave_room(match, request.user)
        except MatchRuleError as exc:
            return _rule_error_response(exc, status.HTTP_409_CONFLICT)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MatchDetailView(APIView):
    def get(self, request, match_id):
        match = get_object_or_404(Match, id=match_id)
        data = serialize_room_state(match, viewer_user_id=request.user.id)
        rounds = Round.objects.filter(match=match).order_by("number")
        data["rounds"] = [
            {
                "number": r.number,
                "attacker_id": str(r.attacker_id),
                "category": r.category,
                "winner_id": str(r.winner_id) if r.winner_id else None,
                "tiebreak": r.tiebreak,
                "tiebreak_method": r.tiebreak_method,
            }
            for r in rounds
        ]
        return Response(data)


class MyMatchesView(APIView):
    def get(self, request):
        matches = (
            Match.objects.filter(players__user=request.user)
            .distinct()
            .order_by("-created_at")[:50]
        )
        return Response(
            [serialize_room_state(match, viewer_user_id=request.user.id) for match in matches]
        )
