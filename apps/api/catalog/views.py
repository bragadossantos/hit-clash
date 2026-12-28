from rest_framework import generics, permissions, status
from rest_framework.pagination import CursorPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import CatalogVersion, CatalogVersionStatus, Entity
from .serializers import (
    CatalogVersionSerializer,
    EntityDetailSerializer,
    EntityListSerializer,
)


class EntityCursorPagination(CursorPagination):
    page_size = 20
    ordering = "name"


class EntityListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = EntityListSerializer
    pagination_class = EntityCursorPagination

    def get_queryset(self):
        queryset = Entity.objects.select_related("parent").all()
        kind = self.request.query_params.get("kind")
        query = self.request.query_params.get("q")
        if kind:
            queryset = queryset.filter(kind=kind)
        if query:
            queryset = queryset.filter(name__icontains=query.strip())
        return queryset


class EntityDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = EntityDetailSerializer
    queryset = Entity.objects.select_related("parent").all()
    lookup_field = "id"

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["catalog_version"] = (
            CatalogVersion.objects.filter(status=CatalogVersionStatus.PUBLISHED)
            .order_by("-created_at", "-id")
            .first()
        )
        return context


class CurrentCatalogVersionView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        version = (
            CatalogVersion.objects.filter(status=CatalogVersionStatus.PUBLISHED)
            .order_by("-created_at", "-id")
            .first()
        )
        if not version:
            return Response(
                {
                    "error": {
                        "code": "NOT_FOUND",
                        "message": "Nenhuma versão publicada do catálogo encontrada.",
                    }
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(CatalogVersionSerializer(version).data)
