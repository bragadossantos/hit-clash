from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from catalog.models import Entity, EntityKind


class AccountsAPITests(APITestCase):
    def setUp(self):
        self.register_url = reverse("auth-register")
        self.login_url = reverse("auth-login")
        self.refresh_url = reverse("auth-refresh")
        self.logout_url = reverse("auth-logout")
        self.me_url = reverse("me")
        self.collection_url = reverse("me-collection")

        self.entity = Entity.objects.create(
            kind=EntityKind.ARTIST,
            name="Artista Teste",
            external_ids={"spotify": "sp-123"},
        )

    def _register_and_auth(self, username="jogador1", email="j1@example.com", password="StrongPassword123!"):
        res = self.client.post(
            self.register_url,
            {
                "username": username,
                "email": email,
                "password": password,
                "display_name": "Jogador Um",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res.data

    def test_protected_endpoint_requires_auth(self):
        res = self.client.get(self.me_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn("error", res.data)
        self.assertEqual(res.data["error"]["code"], "UNAUTHORIZED")

    def test_register_login_refresh_and_logout(self):
        reg = self._register_and_auth()
        self.assertEqual(reg["user"]["role"], "player")
        self.assertEqual(reg["user"]["rating"], 1000)
        self.assertEqual(reg["user"]["tier"], "bronze")

        # Login
        login_res = self.client.post(
            self.login_url,
            {"username": "jogador1", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        refresh = login_res.data["refresh"]

        # Refresh
        refresh_res = self.client.post(self.refresh_url, {"refresh": refresh}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)
        new_refresh = refresh_res.data["refresh"]

        # Logout (blacklist)
        logout_res = self.client.post(self.logout_url, {"refresh": new_refresh}, format="json")
        self.assertEqual(logout_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_me_get_patch_and_public_player(self):
        reg = self._register_and_auth()
        user_id = reg["user"]["user_id"]

        patch_res = self.client.patch(
            self.me_url,
            {"display_name": "DJ Teste", "favorite_genres": ["hip-hop", "kizomba"]},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["display_name"], "DJ Teste")
        self.assertEqual(patch_res.data["favorite_genres"], ["hip-hop", "kizomba"])

        # Public player profile does not expose email
        self.client.credentials()
        pub_res = self.client.get(reverse("player-public-detail", kwargs={"user_id": user_id}))
        self.assertEqual(pub_res.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_res.data["display_name"], "DJ Teste")
        self.assertNotIn("email", pub_res.data)

    def test_collection_add_list_and_delete(self):
        self._register_and_auth()

        add_res = self.client.post(
            self.collection_url,
            {"entity_id": str(self.entity.id)},
            format="json",
        )
        self.assertEqual(add_res.status_code, status.HTTP_201_CREATED)

        list_res = self.client.get(self.collection_url)
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)
        self.assertEqual(list_res.data[0]["name"], "Artista Teste")

        del_res = self.client.delete(
            reverse("me-collection-detail", kwargs={"entity_id": self.entity.id})
        )
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(len(self.client.get(self.collection_url).data), 0)
