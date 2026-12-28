"""Normalização por percentil dentro da categoria e versão (docs/03-atributos-e-pontuacao.md)."""
from collections import defaultdict
from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction
from catalog.models import CardValue, CatalogVersion, CatalogVersionStatus, RawStat


def compute_percentiles(values_by_entity: dict[str, Decimal]) -> dict[str, Decimal]:
    """
    Calcula o percentil (0–100) para cada entidade:
      valor_normalizado = 100 * (nº de cartas com valor <= v) / (nº total de cartas com esse atributo)
    """
    total = len(values_by_entity)
    if total == 0:
        return {}

    all_values = list(values_by_entity.values())
    result: dict[str, Decimal] = {}
    for entity_id, value in values_by_entity.items():
        count_lte = sum(1 for other in all_values if other <= value)
        normalized = (Decimal(count_lte) * Decimal("100")) / Decimal(total)
        result[entity_id] = normalized.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return result


@transaction.atomic
def normalize_catalog_version(version: CatalogVersion, publish: bool = False) -> int:
    """
    Gera registos CardValue a partir dos RawStat da versão informada.
    Nunca apaga RawStat nem versões antigas.
    """
    # Agrupa os valores brutos mais recentes por (categoria, entidade)
    latest_by_cat_entity: dict[str, dict[str, Decimal]] = defaultdict(dict)
    raw_stats = RawStat.objects.filter(version=version).order_by("collected_at", "id")

    for stat in raw_stats:
        latest_by_cat_entity[stat.category][str(stat.entity_id)] = stat.value

    created_or_updated = 0
    for category, entity_values in latest_by_cat_entity.items():
        percentiles = compute_percentiles(entity_values)
        for entity_id, normalized in percentiles.items():
            CardValue.objects.update_or_create(
                version=version,
                entity_id=entity_id,
                category=category,
                defaults={"normalized": normalized},
            )
            created_or_updated += 1

    if publish:
        CatalogVersion.objects.filter(status=CatalogVersionStatus.PUBLISHED).exclude(
            id=version.id
        ).update(status=CatalogVersionStatus.RETIRED)
        version.status = CatalogVersionStatus.PUBLISHED
        version.save(update_fields=["status"])

    return created_or_updated
