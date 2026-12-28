from decimal import Decimal
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from .models import CatalogVersion, CatalogVersionStatus, Entity, EntityKind, RawStat
from .services.normalization import compute_percentiles, normalize_catalog_version


class CatalogNormalizationTests(APITestCase):
    def setUp(self):
        self.e1 = Entity.objects.create(kind=EntityKind.ARTIST, name="Alfa")
        self.e2 = Entity.objects.create(kind=EntityKind.ARTIST, name="Beta")
        self.e3 = Entity.objects.create(kind=EntityKind.ALBUM, name="Gama")
        self.e4 = Entity.objects.create(kind=EntityKind.TRACK, name="Delta")

    def test_compute_percentiles(self):
        res = compute_percentiles(
            {
                "a": Decimal("10"),
                "b": Decimal("20"),
                "c": Decimal("30"),
                "d": Decimal("40"),
            }
        )
        self.assertEqual(res["a"], Decimal("25.00"))
        self.assertEqual(res["b"], Decimal("50.00"))
        self.assertEqual(res["c"], Decimal("75.00"))
        self.assertEqual(res["d"], Decimal("100.00"))

    def test_normalize_and_publish_preserves_old_version(self):
        v1 = CatalogVersion.objects.create(status=CatalogVersionStatus.PUBLISHED)
        v2 = CatalogVersion.objects.create(status=CatalogVersionStatus.DRAFT)
        now = timezone.now()

        for entity, value in [(self.e1, 10), (self.e2, 50), (self.e3, 80), (self.e4, 100)]:
            RawStat.objects.create(
                entity=entity,
                category="streaming",
                attribute="spotify_popularity",
                value=Decimal(str(value)),
                source="spotify",
                collected_at=now,
                version=v2,
            )

        count = normalize_catalog_version(v2, publish=True)
        self.assertEqual(count, 4)

        v1.refresh_from_db()
        v2.refresh_from_db()
        self.assertEqual(v1.status, CatalogVersionStatus.RETIRED)
        self.assertEqual(v2.status, CatalogVersionStatus.PUBLISHED)
        self.assertEqual(RawStat.objects.filter(version=v2).count(), 4)

        # Current version endpoint
        cur_res = self.client.get(reverse("catalog-version-current"))
        self.assertEqual(cur_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cur_res.data["id"], str(v2.id))

        # Entity detail returns normalized stats from published version
        detail_res = self.client.get(reverse("catalog-entity-detail", kwargs={"id": self.e4.id}))
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_res.data["version_id"], str(v2.id))
        self.assertEqual(detail_res.data["stats"]["streaming"], 100.0)

        # Search filter by kind & query
        search_res = self.client.get(reverse("catalog-entities"), {"kind": "artist", "q": "Al"})
        self.assertEqual(search_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(search_res.data["results"]), 1)
        self.assertEqual(search_res.data["results"][0]["name"], "Alfa")
