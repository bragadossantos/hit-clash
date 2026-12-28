from django.urls import path
from .views import (
    CreateRoomView,
    JoinRoomView,
    LeaveRoomView,
    MatchDetailView,
    MyMatchesView,
    RoomDetailView,
    SubmitHandView,
)

urlpatterns = [
    path("rooms", CreateRoomView.as_view(), name="rooms-create"),
    path("rooms/<str:code>", RoomDetailView.as_view(), name="rooms-detail"),
    path("rooms/<str:code>/join", JoinRoomView.as_view(), name="rooms-join"),
    path("rooms/<str:code>/hand", SubmitHandView.as_view(), name="rooms-hand"),
    path("rooms/<str:code>/leave", LeaveRoomView.as_view(), name="rooms-leave"),
    path("matches/<uuid:match_id>", MatchDetailView.as_view(), name="matches-detail"),
    path("me/matches", MyMatchesView.as_view(), name="me-matches"),
]
