"""
Cliente YouTube Data API v3.
Seguir limites de quota e regras de docs/07-integracoes-externas.md secção 7.2.
Credenciais apenas via variável de ambiente: YOUTUBE_API_KEY.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any

import requests

API_BASE_URL = "https://www.googleapis.com/youtube/v3"


@dataclass
class YouTubeConfig:
    api_key: str
    timeout_seconds: int = 10

    @classmethod
    def from_env(cls) -> YouTubeConfig:
        api_key = os.environ.get("YOUTUBE_API_KEY", "")
        if not api_key:
            raise RuntimeError("YOUTUBE_API_KEY deve estar definido nas variáveis de ambiente.")
        return cls(api_key=api_key)


class YouTubeClient:
    """Cliente minimalista com suporte a pedidos em lote para poupar quota diária."""

    def __init__(self, config: YouTubeConfig) -> None:
        self._config = config

    def get_videos_statistics(self, video_ids: list[str]) -> list[dict[str, Any]]:
        if not video_ids:
            return []
        # A API do YouTube aceita até 50 IDs por chamada
        results: list[dict[str, Any]] = []
        for idx in range(0, len(video_ids), 50):
            batch = video_ids[idx : idx + 50]
            response = requests.get(
                f"{API_BASE_URL}/videos",
                params={
                    "part": "statistics",
                    "id": ",".join(batch),
                    "key": self._config.api_key,
                },
                timeout=self._config.timeout_seconds,
            )
            response.raise_for_status()
            results.extend(response.json().get("items", []))
        return results

    def get_channel_statistics(self, channel_id: str) -> dict[str, Any] | None:
        response = requests.get(
            f"{API_BASE_URL}/channels",
            params={
                "part": "statistics",
                "id": channel_id,
                "key": self._config.api_key,
            },
            timeout=self._config.timeout_seconds,
        )
        response.raise_for_status()
        items = response.json().get("items", [])
        return items[0] if items else None
