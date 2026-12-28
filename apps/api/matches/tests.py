from decimal import Decimal
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from accounts.models import Profile
from catalog.models import CardValue, CatalogVersion, CatalogVersionStatus, Entity, EntityKind
from .elo import compute_elo_delta, tier_for_rating
from .models import MatchMode, MatchStatus
from .service import (
    MatchRuleError,
    apply_attack_server,
    create_room,
    join_room,
    play_card_server,
    start_match_server,
    submit_hand,
)

User = get_user_model()


class EloTests(APITestCase):
    def test_elo_delta_and_tier_thresholds(self):
        self.assertEqual(compute_elo_delta(1000, 1000, 1.0), 16)
        self.assertEqual(compute_elo_delta(1000, 1000, 0.0), -16)
        self.assertEqual(compute_elo_delta(1000, 1000, 0.5), 0)
        self.assertEqual(tier_for_rating(1000), "bronze")
        self.assertEqual(tier_for_rating(1100), "silver")
        self.assertEqual(tier_for_rating(1300), "gold")
        self.assertEqual(tier_for_rating(1550), "platinum")
        self.assertEqual(tier_for_rating(1800), "diamond")
        self.assertEqual(tier_for_rating(2050), "master")


class MatchesAndRoomsAPITests(APITestCase):
    def setUp(self):
        self.version = CatalogVersion.objects.create(status=CatalogVersionStatus.PUBLISHED)
        self.entities_p1 = []
        self.entities_p2 = []
        self.entities_p3 = []

        for i in range(7):
            e1 = Entity.objects.create(kind=EntityKind.ARTIST, name=f"P1 Artist {i}")
            e2 = Entity.objects.create(kind=EntityKind.ARTIST, name=f"P2 Artist {i}")
            e3 = Entity.objects.create(kind=EntityKind.ARTIST, name=f"P3 Artist {i}")
            CardValue.objects.create(
                version=self.version, entity=e1, category="streaming", normalized=Decimal("90.00")
            )
            CardValue.objects.create(
                version=self.version, entity=e2, category="streaming", normalized=Decimal("50.00")
            )
            CardValue.objects.create(
                version=self.version, entity=e3, category="streaming", normalized=Decimal("20.00")
            )
            self.entities_p1.append(e1)
            self.entities_p2.append(e2)
            self.entities_p3.append(e3)

        self.u1 = User.objects.create_user(username="u1", email="u1@example.com", password="pw")
        self.u2 = User.objects.create_user(username="u2", email="u2@example.com", password="pw")
        self.u3 = User.objects.create_user(username="u3", email="u3@example.com", password="pw")
        Profile.objects.create(user=self.u1, display_name="User 1")
        Profile.objects.create(user=self.u2, display_name="User 2")
        Profile.objects.create(user=self.u3, display_name="User 3")

    def test_room_rest_lifecycle_and_room_full(self):
        self.client.force_authenticate(user=self.u1)
        create_res = self.client.post(reverse("rooms-create"), {"mode": "x1"}, format="json")
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        code = create_res.data["room_code"]

        # U2 joins
        self.client.force_authenticate(user=self.u2)
        join_res = self.client.post(reverse("rooms-join", kwargs={"code": code}))
        self.assertEqual(join_res.status_code, status.HTTP_200_OK)

        # U3 cannot join full X1 room
        self.client.force_authenticate(user=self.u3)
        full_res = self.client.post(reverse("rooms-join", kwargs={"code": code}))
        self.assertEqual(full_res.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(full_res.data["error"]["code"], "ROOM_FULL")

        # U2 submits hand
        self.client.force_authenticate(user=self.u2)
        hand_res = self.client.post(
            reverse("rooms-hand", kwargs={"code": code}),
            {"entity_ids": [str(e.id) for e in self.entities_p2]},
            format="json",
        )
        self.assertEqual(hand_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(hand_res.data["my_hand"]), 7)

        # U1 cannot see U2's hand
        self.client.force_authenticate(user=self.u1)
        detail_res = self.client.get(reverse("rooms-detail", kwargs={"code": code}))
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(detail_res.data["my_hand"]), 0)

    def test_full_x1_match_updates_elo_and_history(self):
        match = create_room(self.u1, mode=MatchMode.X1)
        join_room(match, self.u2)
        submit_hand(match, self.u1, [e.id for e in self.entities_p1])
        submit_hand(match, self.u2, [e.id for e in self.entities_p2])
        start_match_server(match, self.u1)

        # Non-attacker cannot choose category
        with self.assertRaises(MatchRuleError):
            apply_attack_server(match, self.u2, "streaming")

        for i in range(7):
            match.refresh_from_db()
            attacker = self.u1 if match.current_attacker_seat == 0 else self.u2
            apply_attack_server(match, attacker, "streaming")
            play_card_server(match, self.u1, self.entities_p1[i].id)
            play_card_server(match, self.u2, self.entities_p2[i].id)

        match.refresh_from_db()
        self.assertEqual(match.status, MatchStatus.FINISHED)

        self.u1.profile.refresh_from_db()
        self.u2.profile.refresh_from_db()
        self.assertGreater(self.u1.profile.rating, 1000)
        self.assertLess(self.u2.profile.rating, 1000)

        # REST match detail & my matches
        self.client.force_authenticate(user=self.u1)
        hist_res = self.client.get(reverse("me-matches"))
        self.assertEqual(hist_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(hist_res.data), 1)

        detail_res = self.client.get(reverse("matches-detail", kwargs={"match_id": match.id}))
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(detail_res.data["rounds"]), 7)

    def test_open_field_eliminates_lowest_each_round(self):
        match = create_room(self.u1, mode=MatchMode.OPEN_FIELD)
        join_room(match, self.u2)
        join_room(match, self.u3)
        submit_hand(match, self.u1, [e.id for e in self.entities_p1])
        submit_hand(match, self.u2, [e.id for e in self.entities_p2])
        submit_hand(match, self.u3, [e.id for e in self.entities_p3])
        start_match_server(match, self.u1)

        # Round 1: all 3 play, u3 has lowest score and value -> eliminated
        apply_attack_server(match, self.u1, "streaming")
        play_card_server(match, self.u1, self.entities_p1[0].id)
        play_card_server(match, self.u2, self.entities_p2[0].id)
        out = play_card_server(match, self.u3, self.entities_p3[0].id)
        self.assertEqual(out["resolved"]["eliminated_user_id"], str(self.u3.id))

        # Eliminated player cannot play in round 2
        match.refresh_from_db()
        apply_attack_server(match, self.u2, "streaming")
        with self.assertRaises(MatchRuleError):
            play_card_server(match, self.u3, self.entities_p3[1].id)
