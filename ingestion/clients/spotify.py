"""
Cliente Spotify Web API (Client Credentials).
Seguir regras e atribuição de docs/07-integracoes-externas.md secção 7.1.
Credenciais apenas via variáveis de ambiente: SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET.
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any

import requests

TOKEN_URL = "https://accounts.spotify.com/api/token"
API_BASE_URL = "https://api.spotify.com/v1"


@dataclass
class SpotifyConfig:
    client_id: str
    client_secret: str
    timeout_seconds: int = 10

    @classmethod
    def from_env(cls) -> SpotifyConfig:
        client_id = os.environ.get("SPOTIFY_CLIENT_ID", "")
        client_secret = os.environ.get("SPOTIFY_CLIENT_SECRET", "")
        if not client_id or not client_secret:
            raise RuntimeError(
                "SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET devem estar definidos nas variáveis de ambiente."
            )
        return cls(client_id=client_id, client_secret=client_secret)


class SpotifyClient:
    """Cliente minimalista para recolha de popularidade e metadados públicos."""

    def __init__(self, config: SpotifyConfig) -> None:
        self._config = config
        self._access_token: str | None = None

    def authenticate(self) -> str:
        response = requests.post(
            TOKEN_URL,
            data={"grant_type": "client_credentials"},
            auth=(self._config.client_id, self._config.client_secret),
            timeout=self._config.timeout_seconds,
        )
        response.raise_for_status()
        payload = response.json()
        self._access_token = payload["access_token"]
        return self._access_token

    def get_artist(self, spotify_id: str) -> dict[str, Any]:
        return self._get(f"/artists/{spotify_id}")

    def get_album(self, spotify_id: str) -> dict[str, Any]:
        return self._get(f"/albums/{spotify_id}")

    def get_track(self, spotify_id: str) -> dict[str, Any]:
        return self._get(f"/tracks/{spotify_id}")

    def _get(self, path: str) -> dict[str, Any]:
        if not self._access_token:
            self.authenticate()
        response = requests.get(
            f"{API_BASE_URL}{path}",
            headers={"Authorization": f"Bearer {self._access_token}"},
            timeout=self._config.timeout_seconds,
        )
        response.raise_for_status()
        return response.json()
