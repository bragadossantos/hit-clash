"""Match, room and round models following docs/05-modelo-de-dados.md secção 5.3."""
import random
import string
import uuid
from django.conf import settings
from django.db import models


def generate_room_code(length: int = 6) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(random.choices(alphabet, k=length))


class MatchMode(models.TextChoices):
    X1 = "x1", "X1"
    OPEN_FIELD = "open_field", "Campo aberto"
    TOURNAMENT = "tournament", "Torneio"


class MatchStatus(models.TextChoices):
    LOBBY = "lobby", "Lobby"
    PLAYING = "playing", "Em curso"
    FINISHED = "finished", "Terminada"
    ABANDONED = "abandoned", "Abandonada"


class Match(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room_code = models.CharField(max_length=12, unique=True, default=generate_room_code)
    mode = models.CharField(max_length=16, choices=MatchMode.choices, default=MatchMode.X1)
    status = models.CharField(max_length=16, choices=MatchStatus.choices, default=MatchStatus.LOBBY)
    version = models.ForeignKey(
        "catalog.CatalogVersion",
        on_delete=models.PROTECT,
        related_name="matches",
    )
    rounds_total = models.IntegerField(default=7)
    current_round = models.IntegerField(default=0)
    current_attacker_seat = models.IntegerField(default=0)
    current_category = models.CharField(max_length=64, null=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_matches",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "match"
        ordering = ["-created_at"]

    def max_players(self) -> int:
        if self.mode == MatchMode.X1:
            return 2
        return 5

    def min_players(self) -> int:
        if self.mode == MatchMode.X1:
            return 2
        return 3

    def __str__(self) -> str:
        return f"Sala {self.room_code} ({self.mode} · {self.status})"


class MatchPlayer(models.Model):
    match = models.ForeignKey(Match, on_delete=models.CASCADE, related_name="players")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="match_entries",
    )
    seat = models.IntegerField()
    points = models.IntegerField(default=0)
    round_wins = models.IntegerField(default=0)
    eliminated_in = models.IntegerField(null=True, blank=True)
    hand_confirmed = models.BooleanField(default=False)

    class Meta:
        db_table = "match_player"
        constraints = [
            models.UniqueConstraint(fields=["match", "user"], name="uniq_match_player"),
            models.UniqueConstraint(fields=["match", "seat"], name="uniq_match_seat"),
        ]
        ordering = ["seat"]

    @property
    def eliminated(self) -> bool:
        return self.eliminated_in is not None


class MatchHand(models.Model):
    match = models.ForeignKey(Match, on_delete=models.CASCADE, related_name="hands")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    entity = models.ForeignKey("catalog.Entity", on_delete=models.PROTECT)

    class Meta:
        db_table = "match_hand"
        constraints = [
            models.UniqueConstraint(
                fields=["match", "user", "entity"],
                name="uniq_match_hand_card",
            ),
        ]


class Round(models.Model):
    match = models.ForeignKey(Match, on_delete=models.CASCADE, related_name="rounds")
    number = models.IntegerField()
    attacker = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    category = models.CharField(max_length=64)
    winner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="won_rounds",
    )
    tiebreak = models.BooleanField(default=False)
    tiebreak_method = models.CharField(max_length=32, default="none")

    class Meta:
        db_table = "round"
        constraints = [
            models.UniqueConstraint(fields=["match", "number"], name="uniq_match_round_number"),
        ]
        ordering = ["number"]


class RoundPlay(models.Model):
    match = models.ForeignKey(Match, on_delete=models.CASCADE, related_name="round_plays")
    round_number = models.IntegerField()
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    entity = models.ForeignKey("catalog.Entity", on_delete=models.PROTECT)
    value = models.DecimalField(max_digits=5, decimal_places=2)

    class Meta:
        db_table = "round_play"
        constraints = [
            models.UniqueConstraint(
                fields=["match", "round_number", "user"],
                name="uniq_round_play_user",
            ),
        ]
        ordering = ["round_number", "user_id"]
