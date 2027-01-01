"""
Serviço autoritativo de salas e partidas no servidor.
Espelha as regras de packages/engine (docs/02-regras-do-jogo.md).
"""
from __future__ import annotations

from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from accounts.models import Profile
from catalog.models import CardValue, CatalogVersion, CatalogVersionStatus, Entity
from .elo import compute_elo_delta, tier_for_rating
from .models import (
    Match,
    MatchHand,
    MatchMode,
    MatchPlayer,
    MatchStatus,
    Round,
    RoundPlay,
)

HAND_SIZE = 7
SECONDARY_TIE_BREAK_CATEGORY: dict[str, str] = {
    "charts": "streaming",
    "streaming": "video",
    "video": "streaming",
    "awards": "charts",
    "records": "awards",
    "brand": "streaming",
    "dj_radio": "streaming",
}


class MatchRuleError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def get_current_published_version() -> CatalogVersion:
    version = (
        CatalogVersion.objects.filter(status=CatalogVersionStatus.PUBLISHED)
        .order_by("-created_at", "-id")
        .first()
    )
    if not version:
        raise MatchRuleError(
            "NO_CATALOG_VERSION",
            "Não existe nenhuma versão publicada do catálogo para criar salas.",
        )
    return version


def serialize_room_state(match: Match, viewer_user_id=None) -> dict:
    players = list(match.players.select_related("user", "user__profile").order_by("seat"))
    used_by_user: dict[str, set[str]] = {}
    for play in match.round_plays.all():
        used_by_user.setdefault(str(play.user_id), set()).add(str(play.entity_id))

    viewer_hand = []
    if viewer_user_id is not None:
        viewer_hand = [
            {
                "entity_id": str(h.entity_id),
                "name": h.entity.name,
                "kind": h.entity.kind,
                "used": str(h.entity_id) in used_by_user.get(str(viewer_user_id), set()),
            }
            for h in match.hands.select_related("entity").filter(user_id=viewer_user_id)
        ]

    current_round_played_ids = []
    if match.status == MatchStatus.PLAYING and match.current_round > 0:
        current_round_played_ids = [
            str(uid)
            for uid in match.round_plays.filter(round_number=match.current_round).values_list(
                "user_id", flat=True
            )
        ]

    return {
        "id": str(match.id),
        "room_code": match.room_code,
        "mode": match.mode,
        "status": match.status,
        "version_id": str(match.version_id),
        "rounds_total": match.rounds_total,
        "current_round": match.current_round,
        "current_attacker_seat": match.current_attacker_seat,
        "current_category": match.current_category,
        "created_by": str(match.created_by_id),
        "players": [
            {
                "user_id": str(p.user_id),
                "username": p.user.username,
                "display_name": p.user.profile.display_name if hasattr(p.user, "profile") else p.user.username,
                "seat": p.seat,
                "points": p.points,
                "round_wins": p.round_wins,
                "eliminated_in": p.eliminated_in,
                "hand_confirmed": p.hand_confirmed,
                "played_current_round": str(p.user_id) in current_round_played_ids,
            }
            for p in players
        ],
        "my_hand": viewer_hand,
    }


@transaction.atomic
def create_room(user, mode: str = MatchMode.X1) -> Match:
    if mode not in {MatchMode.X1, MatchMode.OPEN_FIELD}:
        raise MatchRuleError("INVALID_MODE", f"Modo '{mode}' inválido.")
    version = get_current_published_version()
    match = Match.objects.create(
        mode=mode,
        status=MatchStatus.LOBBY,
        version=version,
        created_by=user,
    )
    MatchPlayer.objects.create(match=match, user=user, seat=0)
    return match


@transaction.atomic
def join_room(match: Match, user) -> MatchPlayer:
    if match.status != MatchStatus.LOBBY:
        raise MatchRuleError("ROOM_ALREADY_STARTED", "A sala já iniciou ou terminou.")
    existing = MatchPlayer.objects.filter(match=match, user=user).first()
    if existing:
        return existing
    current_count = match.players.count()
    if current_count >= match.max_players():
        raise MatchRuleError("ROOM_FULL", "A sala já atingiu o número máximo de jogadores.")
    next_seat = (match.players.order_by("-seat").first().seat + 1) if current_count else 0
    return MatchPlayer.objects.create(match=match, user=user, seat=next_seat)


@transaction.atomic
def leave_room(match: Match, user) -> None:
    if match.status != MatchStatus.LOBBY:
        raise MatchRuleError("ROOM_ALREADY_STARTED", "Não é possível sair depois da partida começar.")
    MatchHand.objects.filter(match=match, user=user).delete()
    MatchPlayer.objects.filter(match=match, user=user).delete()


@transaction.atomic
def submit_hand(match: Match, user, entity_ids: list) -> None:
    if match.status != MatchStatus.LOBBY:
        raise MatchRuleError("INVALID_PHASE", "A mão só pode ser enviada no lobby.")
    mp = MatchPlayer.objects.filter(match=match, user=user).first()
    if not mp:
        raise MatchRuleError("NOT_IN_ROOM", "Não pertence a esta sala.")
    str_ids = [str(eid) for eid in entity_ids]
    if len(str_ids) != HAND_SIZE or len(set(str_ids)) != HAND_SIZE:
        raise MatchRuleError(
            "INVALID_HAND_SIZE",
            f"A mão deve conter exatamente {HAND_SIZE} cartas distintas.",
        )
    entities = list(Entity.objects.filter(id__in=str_ids))
    if len(entities) != HAND_SIZE:
        raise MatchRuleError("CARD_NOT_FOUND", "Uma ou mais cartas não existem no catálogo.")

    MatchHand.objects.filter(match=match, user=user).delete()
    MatchHand.objects.bulk_create(
        [MatchHand(match=match, user=user, entity=entity) for entity in entities]
    )
    mp.hand_confirmed = True
    mp.save(update_fields=["hand_confirmed"])


@transaction.atomic
def start_match_server(match: Match, requester) -> Match:
    if match.created_by_id != requester.id:
        raise MatchRuleError("FORBIDDEN", "Apenas o criador da sala pode iniciar a partida.")
    if match.status != MatchStatus.LOBBY:
        raise MatchRuleError("INVALID_PHASE", "A partida já foi iniciada.")
    players = list(match.players.order_by("seat"))
    if len(players) < match.min_players() or len(players) > match.max_players():
        raise MatchRuleError(
            "INVALID_PLAYER_COUNT",
            f"Este modo requer entre {match.min_players()} e {match.max_players()} jogadores.",
        )
    if not all(p.hand_confirmed for p in players):
        raise MatchRuleError("HANDS_NOT_CONFIRMED", "Todos os jogadores devem confirmar a mão.")

    match.status = MatchStatus.PLAYING
    match.current_round = 1
    match.current_attacker_seat = players[0].seat
    match.current_category = None
    match.save(update_fields=["status", "current_round", "current_attacker_seat", "current_category"])
    return match


def _get_card_stat(version_id, entity_id, category: str) -> Decimal:
    cv = CardValue.objects.filter(
        version_id=version_id,
        entity_id=entity_id,
        category=category,
    ).first()
    return cv.normalized if cv else Decimal("0.00")


@transaction.atomic
def apply_attack_server(match: Match, user, category: str) -> Round:
    if match.status != MatchStatus.PLAYING:
        raise MatchRuleError("INVALID_PHASE", "A partida não está em curso.")
    mp = MatchPlayer.objects.filter(match=match, user=user).first()
    if not mp or mp.eliminated:
        raise MatchRuleError("NOT_YOUR_TURN", "Não pode atacar nesta ronda.")
    if mp.seat != match.current_attacker_seat:
        raise MatchRuleError("NOT_YOUR_TURN", "Não é o seu turno de ataque.")
    if match.current_category:
        raise MatchRuleError("INVALID_PHASE", "A categoria desta ronda já foi escolhida.")
    exists_in_version = CardValue.objects.filter(
        version_id=match.version_id, category=category
    ).exists()
    if not exists_in_version:
        raise MatchRuleError("INVALID_CATEGORY", f"Categoria '{category}' inexistente nesta versão.")

    match.current_category = category
    match.save(update_fields=["current_category"])
    round_obj, _ = Round.objects.update_or_create(
        match=match,
        number=match.current_round,
        defaults={"attacker": user, "category": category},
    )
    return round_obj


@transaction.atomic
def play_card_server(match: Match, user, entity_id) -> dict:
    if match.status != MatchStatus.PLAYING:
        raise MatchRuleError("INVALID_PHASE", "A partida não está em curso.")
    if not match.current_category:
        raise MatchRuleError("INVALID_PHASE", "Aguardando escolha da categoria de ataque.")
    mp = MatchPlayer.objects.filter(match=match, user=user).first()
    if not mp or mp.eliminated:
        raise MatchRuleError("PLAYER_ELIMINATED", "Jogador eliminado ou fora da partida.")
    in_hand = MatchHand.objects.filter(match=match, user=user, entity_id=entity_id).exists()
    if not in_hand:
        raise MatchRuleError("CARD_NOT_IN_HAND", "A carta não pertence à sua mão.")
    already_used = RoundPlay.objects.filter(
        match=match, user=user, entity_id=entity_id
    ).exists()
    if already_used:
        raise MatchRuleError("CARD_ALREADY_PLAYED", "Esta carta já foi usada nesta partida.")
    already_this_round = RoundPlay.objects.filter(
        match=match, round_number=match.current_round, user=user
    ).exists()
    if already_this_round:
        raise MatchRuleError("ALREADY_PLAYED", "Já jogou uma carta nesta ronda.")

    value = _get_card_stat(match.version_id, entity_id, match.current_category)
    RoundPlay.objects.create(
        match=match,
        round_number=match.current_round,
        user=user,
        entity_id=entity_id,
        value=value,
    )

    active_players = list(match.players.filter(eliminated_in__isnull=True).order_by("seat"))
    played_count = RoundPlay.objects.filter(
        match=match, round_number=match.current_round
    ).count()

    resolved_payload = None
    if played_count >= len(active_players):
        resolved_payload = resolve_round_server(match)

    return {"accepted": True, "resolved": resolved_payload}


@transaction.atomic
def resolve_round_server(match: Match) -> dict:
    category = match.current_category
    round_number = match.current_round
    plays = list(
        RoundPlay.objects.select_related("user", "entity").filter(
            match=match, round_number=round_number
        )
    )
    active_players = list(match.players.filter(eliminated_in__isnull=True).order_by("seat"))
    player_by_user = {p.user_id: p for p in active_players}

    max_val = max(p.value for p in plays)
    leaders = [p for p in plays if p.value == max_val]

    tiebreak = False
    tiebreak_method = "none"
    winner_user = None

    if len(leaders) == 1:
        winner_user = leaders[0].user
    else:
        tiebreak = True
        sec_cat = SECONDARY_TIE_BREAK_CATEGORY.get(category)
        if sec_cat:
            sec_scores = [
                (_get_card_stat(match.version_id, p.entity_id, sec_cat), p) for p in leaders
            ]
            max_sec = max(s for s, _ in sec_scores)
            sec_leaders = [p for s, p in sec_scores if s == max_sec]
            if len(sec_leaders) == 1:
                winner_user = sec_leaders[0].user
                tiebreak_method = "secondary_category"
        if winner_user is None:
            # Desempate por vitórias anteriores
            leaders_sorted = sorted(
                leaders,
                key=lambda p: player_by_user[p.user_id].round_wins,
                reverse=True,
            )
            best_wins = player_by_user[leaders_sorted[0].user_id].round_wins
            win_leaders = [
                p for p in leaders_sorted if player_by_user[p.user_id].round_wins == best_wins
            ]
            if len(win_leaders) == 1:
                winner_user = win_leaders[0].user
                tiebreak_method = "previous_round_wins"
            else:
                tiebreak_method = "unresolved"

    if winner_user is not None:
        wmp = player_by_user[winner_user.id]
        wmp.points += 1
        wmp.round_wins += 1
        wmp.save(update_fields=["points", "round_wins"])

    eliminated_user_id = None
    if match.mode == MatchMode.OPEN_FIELD and len(active_players) > 1:
        play_value_map = {p.user_id: p.value for p in plays}
        victim = min(
            active_players,
            key=lambda p: (p.points, p.round_wins, play_value_map.get(p.user_id, Decimal("0")), str(p.user_id)),
        )
        victim.eliminated_in = round_number
        victim.save(update_fields=["eliminated_in"])
        eliminated_user_id = str(victim.user_id)

    Round.objects.filter(match=match, number=round_number).update(
        winner=winner_user,
        tiebreak=tiebreak,
        tiebreak_method=tiebreak_method,
    )

    remaining_active = list(match.players.filter(eliminated_in__isnull=True).order_by("seat"))
    finished_payload = None
    if len(remaining_active) <= 1 or round_number >= match.rounds_total:
        finished_payload = finish_match_server(match)
    else:
        # Avança para o próximo atacante ativo
        seats = [p.seat for p in remaining_active]
        next_seats = [s for s in seats if s > match.current_attacker_seat]
        match.current_attacker_seat = next_seats[0] if next_seats else seats[0]
        match.current_round = round_number + 1
        match.current_category = None
        match.save(update_fields=["current_round", "current_attacker_seat", "current_category"])

    return {
        "round_number": round_number,
        "category": category,
        "winner_id": str(winner_user.id) if winner_user else None,
        "tiebreak": tiebreak,
        "tiebreak_method": tiebreak_method,
        "eliminated_user_id": eliminated_user_id,
        "plays": [
            {
                "user_id": str(p.user_id),
                "entity_id": str(p.entity_id),
                "value": float(p.value),
            }
            for p in plays
        ],
        "match_finished": finished_payload,
    }


@transaction.atomic
def finish_match_server(match: Match) -> dict:
    players = list(match.players.select_related("user").order_by("-points", "-round_wins", "seat"))
    match.status = MatchStatus.FINISHED
    match.finished_at = timezone.now()
    match.save(update_fields=["status", "finished_at"])

    active = [p for p in players if p.eliminated_in is None]
    pool = active if active else players
    max_points = max(p.points for p in pool)
    winners = [p for p in pool if p.points == max_points]
    winner_ids = [str(p.user_id) for p in winners]

    # Atualização de Elo em X1
    rating_changes: dict[str, int] = {}
    if match.mode == MatchMode.X1 and len(players) == 2:
        p1, p2 = players[0], players[1]
        prof1, _ = Profile.objects.get_or_create(user=p1.user, defaults={"display_name": p1.user.username})
        prof2, _ = Profile.objects.get_or_create(user=p2.user, defaults={"display_name": p2.user.username})
        if len(winners) == 1:
            score1 = 1.0 if p1.user_id == winners[0].user_id else 0.0
        else:
            score1 = 0.5
        delta1 = compute_elo_delta(prof1.rating, prof2.rating, score1)
        delta2 = -delta1
        prof1.rating = max(0, prof1.rating + delta1)
        prof1.tier = tier_for_rating(prof1.rating)
        prof1.save(update_fields=["rating", "tier"])
        prof2.rating = max(0, prof2.rating + delta2)
        prof2.tier = tier_for_rating(prof2.rating)
        prof2.save(update_fields=["rating", "tier"])
        rating_changes = {str(p1.user_id): delta1, str(p2.user_id): delta2}

    return {
        "match_id": str(match.id),
        "winner_ids": winner_ids,
        "standings": [
            {
                "user_id": str(p.user_id),
                "points": p.points,
                "round_wins": p.round_wins,
                "eliminated_in": p.eliminated_in,
                "rating_delta": rating_changes.get(str(p.user_id), 0),
            }
            for p in players
        ],
    }
