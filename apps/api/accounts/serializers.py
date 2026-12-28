from django.contrib.auth import get_user_model
from rest_framework import serializers
from catalog.models import Entity
from .models import CollectionCard, Profile

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    display_name = serializers.CharField(max_length=150, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ("id", "username", "email", "password", "display_name")
        read_only_fields = ("id",)

    def create(self, validated_data):
        display_name = validated_data.pop("display_name", "") or validated_data["username"]
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)
        Profile.objects.create(user=user, display_name=display_name)
        return user


class ProfileSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    role = serializers.CharField(source="user.role", read_only=True)

    class Meta:
        model = Profile
        fields = (
            "user_id",
            "username",
            "email",
            "role",
            "display_name",
            "avatar_url",
            "favorite_genres",
            "rating",
            "tier",
        )
        read_only_fields = ("user_id", "username", "email", "role", "rating", "tier")


class PublicPlayerSerializer(serializers.ModelSerializer):
    user_id = serializers.UUIDField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Profile
        fields = ("user_id", "username", "display_name", "avatar_url", "rating", "tier")


class CollectionCardSerializer(serializers.ModelSerializer):
    entity_id = serializers.UUIDField(source="entity.id", read_only=True)
    name = serializers.CharField(source="entity.name", read_only=True)
    kind = serializers.CharField(source="entity.kind", read_only=True)
    image_url = serializers.URLField(source="entity.image_url", read_only=True)

    class Meta:
        model = CollectionCard
        fields = ("entity_id", "name", "kind", "image_url", "acquired_at")


class AddCollectionCardSerializer(serializers.Serializer):
    entity_id = serializers.UUIDField()

    def validate_entity_id(self, value):
        if not Entity.objects.filter(id=value).exists():
            raise serializers.ValidationError("Carta (entidade) não encontrada no catálogo.")
        return value
