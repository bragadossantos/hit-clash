"""Cálculo de rating Elo e níveis de jogador (docs/03-atributos-e-pontuacao.md secção 3.6)."""
from __future__ import annotations

from accounts.models import PlayerTier

# Limiares iniciais (proposta — ajustar após haver dados reais de jogo)
TIER_THRESHOLDS: list[tuple[int, str]] = [
    (2000, PlayerTier.MASTER),
    (1750, PlayerTier.DIAMOND),
    (1500, PlayerTier.PLATINUM),
    (1250, PlayerTier.GOLD),
    (1050, PlayerTier.SILVER),
    (0, PlayerTier.BRONZE),
]


def tier_for_rating(rating: int) -> str:
    for threshold, tier in TIER_THRESHOLDS:
        if rating >= threshold:
            return tier
    return PlayerTier.BRONZE


def compute_elo_delta(rating_a: int, rating_b: int, score_a: float, k_factor: int = 32) -> int:
    """Devolve o ajuste inteiro de Elo para o jogador A (score_a: 1.0 vitória, 0.5 empate, 0.0 derrota)."""
    expected_a = 1.0 / (1.0 + 10 ** ((rating_b - rating_a) / 400.0))
    return round(k_factor * (score_a - expected_a))
