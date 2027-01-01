"""Catalog models following docs/05-modelo-de-dados.md."""
import uuid
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class EntityKind(models.TextChoices):
    ARTIST = "artist", "Artista"
    ALBUM = "album", "Álbum"
    TRACK = "track", "Música"


class CatalogVersionStatus(models.TextChoices):
    DRAFT = "draft", "Rascunho"
    PUBLISHED = "published", "Publicada"
    RETIRED = "retired", "Arquivada"


class Entity(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kind = models.CharField(max_length=16, choices=EntityKind.choices)
    name = models.CharField(max_length=255)
    parent = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="children",
    )
    image_url = models.URLField(max_length=500, null=True, blank=True)
    external_ids = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "entity"
        ordering = ["name", "id"]
        indexes = [
            models.Index(fields=["kind", "name"]),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.kind})"


class CatalogVersion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=16,
        choices=CatalogVersionStatus.choices,
        default=CatalogVersionStatus.DRAFT,
    )

    class Meta:
        db_table = "catalog_version"
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return f"{self.id} ({self.status})"


class RawStat(models.Model):
    """Valor de origem — nunca apagado (docs/05-modelo-de-dados.md)."""

    id = models.BigAutoField(primary_key=True)
    entity = models.ForeignKey(Entity, on_delete=models.PROTECT, related_name="raw_stats")
    category = models.CharField(max_length=64)
    attribute = models.CharField(max_length=128)
    value = models.DecimalField(max_digits=20, decimal_places=4)
    source = models.CharField(max_length=64)
    collected_at = models.DateTimeField()
    version = models.ForeignKey(
        CatalogVersion,
        on_delete=models.PROTECT,
        related_name="raw_stats",
    )

    class Meta:
        db_table = "raw_stat"
        indexes = [
            models.Index(fields=["version", "category"]),
            models.Index(fields=["entity", "category"]),
        ]

    def __str__(self) -> str:
        return f"{self.entity.name} | {self.category}.{self.attribute}={self.value} ({self.source})"


class CardValue(models.Model):
    """Valor normalizado (0–100) por versão e categoria."""

    version = models.ForeignKey(
        CatalogVersion,
        on_delete=models.PROTECT,
        related_name="card_values",
    )
    entity = models.ForeignKey(Entity, on_delete=models.PROTECT, related_name="card_values")
    category = models.CharField(max_length=64)
    normalized = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )

    class Meta:
        db_table = "card_value"
        constraints = [
            models.UniqueConstraint(
                fields=["version", "entity", "category"],
                name="uniq_card_value_version_entity_category",
            ),
            models.CheckConstraint(
                condition=models.Q(normalized__gte=0) & models.Q(normalized__lte=100),
                name="chk_card_value_normalized_range",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.entity.name} | {self.category}: {self.normalized}"
