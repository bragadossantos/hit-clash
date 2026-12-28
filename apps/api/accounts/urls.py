from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    LogoutView,
    MeView,
    MyCollectionDetailView,
    MyCollectionView,
    PublicPlayerView,
    RegisterView,
)

urlpatterns = [
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/login", TokenObtainPairView.as_view(), name="auth-login"),
    path("auth/refresh", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),
    path("me", MeView.as_view(), name="me"),
    path("me/collection", MyCollectionView.as_view(), name="me-collection"),
    path("me/collection/<uuid:entity_id>", MyCollectionDetailView.as_view(), name="me-collection-detail"),
    path("players/<uuid:user_id>", PublicPlayerView.as_view(), name="player-public-detail"),
]
