from rest_framework import serializers
from .models import MatchMode


class CreateRoomSerializer(serializers.Serializer):
    mode = serializers.ChoiceField(choices=[MatchMode.X1, MatchMode.OPEN_FIELD], default=MatchMode.X1)


class SubmitHandSerializer(serializers.Serializer):
    entity_ids = serializers.ListField(
        child=serializers.UUIDField(),
        min_length=7,
        max_length=7,
    )
