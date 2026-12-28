from rest_framework import serializers
from .models import CardValue, CatalogVersion, Entity


class CatalogVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CatalogVersion
        fields = ("id", "status", "created_at")


class EntityListSerializer(serializers.ModelSerializer):
    parent_id = serializers.UUIDField(source="parent.id", read_only=True, allow_null=True)

    class Meta:
        model = Entity
        fields = ("id", "kind", "name", "parent_id", "image_url", "external_ids")


class EntityDetailSerializer(serializers.ModelSerializer):
    parent_id = serializers.UUIDField(source="parent.id", read_only=True, allow_null=True)
    version_id = serializers.SerializerMethodField()
    stats = serializers.SerializerMethodField()

    class Meta:
        model = Entity
        fields = ("id", "kind", "name", "parent_id", "image_url", "external_ids", "version_id", "stats")

    def get_version_id(self, obj):
        version = self.context.get("catalog_version")
        return str(version.id) if version else None

    def get_stats(self, obj) -> dict[str, float]:
        version = self.context.get("catalog_version")
        if not version:
            return {}
        values = CardValue.objects.filter(version=version, entity=obj)
        return {cv.category: float(cv.normalized) for cv in values}
