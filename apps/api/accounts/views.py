from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from catalog.models import Entity
from .models import CollectionCard, Profile
from .serializers import (
    AddCollectionCardSerializer,
    CollectionCardSerializer,
    ProfileSerializer,
    PublicPlayerSerializer,
    RegisterSerializer,
)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": ProfileSerializer(user.profile).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
            status=status.HTTP_201_CREATED,
        )


class LogoutView(APIView):
    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response(
                {
                    "error": {
                        "code": "BAD_REQUEST",
                        "message": "O campo 'refresh' é obrigatório.",
                    }
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {
                    "error": {
                        "code": "BAD_REQUEST",
                        "message": "Token de refresh inválido ou expirado.",
                    }
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        profile, _ = Profile.objects.get_or_create(
            user=request.user,
            defaults={"display_name": request.user.username},
        )
        return Response(ProfileSerializer(profile).data)

    def patch(self, request):
        profile, _ = Profile.objects.get_or_create(
            user=request.user,
            defaults={"display_name": request.user.username},
        )
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class PublicPlayerView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = PublicPlayerSerializer
    lookup_url_kwarg = "user_id"
    lookup_field = "user__id"
    queryset = Profile.objects.select_related("user").all()


class MyCollectionView(APIView):
    def get(self, request):
        items = CollectionCard.objects.select_related("entity").filter(user=request.user)
        return Response(CollectionCardSerializer(items, many=True).data)

    def post(self, request):
        serializer = AddCollectionCardSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        entity = get_object_or_404(Entity, id=serializer.validated_data["entity_id"])
        item, created = CollectionCard.objects.get_or_create(user=request.user, entity=entity)
        return Response(
            CollectionCardSerializer(item).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class MyCollectionDetailView(APIView):
    def delete(self, request, entity_id):
        item = get_object_or_404(CollectionCard, user=request.user, entity_id=entity_id)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
