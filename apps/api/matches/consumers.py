"""WebSocket consumer for Hit Clash rooms (docs/06-api-e-tempo-real.md secção 6.5)."""
from __future__ import annotations

from datetime import datetime, timezone
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from .models import Match, MatchMode, MatchStatus
from .service import (
    MatchRuleError,
    apply_attack_server,
    play_card_server,
    serialize_room_state,
    start_match_server,
    submit_hand,
)


def _envelope(msg_type: str, payload: dict) -> dict:
    return {
        "type": msg_type,
        "payload": payload,
        "ts": datetime.now(timezone.utc).isoformat(),
    }


class RoomConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get("user")
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.room_code = self.scope["url_route"]["kwargs"]["code"].upper()
        self.group_name = f"room_{self.room_code}"

        state = await self._load_room_state(user.id)
        if state is None:
            await self.close(code=4004)
            return

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json(_envelope("room.state", state))

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        msg_type = content.get("type")
        payload = content.get("payload") or {}
        user = self.scope["user"]

        if msg_type == "ping":
            await self.send_json(_envelope("pong", {}))
            return

        try:
            if msg_type == "mode.set":
                state = await self._set_mode(user, payload.get("mode", ""))
                await self._broadcast("room.state", state)
            elif msg_type == "hand.submit":
                state = await self._submit_hand(user, payload.get("entity_ids", []))
                await self._broadcast("room.state", state)
            elif msg_type == "match.start":
                state = await self._start_match(user)
                await self._broadcast("match.started", state)
            elif msg_type == "round.attack":
                category = payload.get("category", "")
                await self._attack(user, category)
                await self._broadcast("round.attack.accepted", {"category": category})
            elif msg_type == "round.play":
                entity_id = payload.get("entity_id", "")
                result = await self._play_card(user, entity_id)
                # Carta permanece oculta até revelar
                await self._broadcast("round.play.accepted", {"user_id": str(user.id)})
                if result.get("resolved"):
                    resolved = result["resolved"]
                    if resolved.get("eliminated_user_id"):
                        await self._broadcast(
                            "player.eliminated",
                            {
                                "user_id": resolved["eliminated_user_id"],
                                "round": resolved["round_number"],
                            },
                        )
                    await self._broadcast("round.resolved", resolved)
                    if resolved.get("match_finished"):
                        await self._broadcast("match.finished", resolved["match_finished"])
            else:
                await self._send_error("UNKNOWN_MESSAGE", f"Tipo de mensagem '{msg_type}' desconhecido.")
        except MatchRuleError as exc:
            await self._send_error(exc.code, exc.message)

    async def broadcast_event(self, event):
        await self.send_json(_envelope(event["msg_type"], event["payload"]))

    async def _broadcast(self, msg_type: str, payload: dict):
        await self.channel_layer.group_send(
            self.group_name,
            {
                "type": "broadcast_event",
                "msg_type": msg_type,
                "payload": payload,
            },
        )

    async def _send_error(self, code: str, message: str):
        await self.send_json(_envelope("error", {"code": code, "message": message}))

    @database_sync_to_async
    def _load_room_state(self, user_id):
        match = Match.objects.filter(room_code=self.room_code).first()
        if not match:
            return None
        return serialize_room_state(match, viewer_user_id=user_id)

    @database_sync_to_async
    def _set_mode(self, user, mode: str):
        match = Match.objects.get(room_code=self.room_code)
        if match.created_by_id != user.id:
            raise MatchRuleError("FORBIDDEN", "Apenas o criador pode alterar o modo.")
        if match.status != MatchStatus.LOBBY:
            raise MatchRuleError("INVALID_PHASE", "O modo só pode ser alterado no lobby.")
        if mode not in {MatchMode.X1, MatchMode.OPEN_FIELD}:
            raise MatchRuleError("INVALID_MODE", f"Modo '{mode}' inválido.")
        match.mode = mode
        match.save(update_fields=["mode"])
        return serialize_room_state(match)

    @database_sync_to_async
    def _submit_hand(self, user, entity_ids: list):
        match = Match.objects.get(room_code=self.room_code)
        submit_hand(match, user, entity_ids)
        return serialize_room_state(match)

    @database_sync_to_async
    def _start_match(self, user):
        match = Match.objects.get(room_code=self.room_code)
        start_match_server(match, user)
        return serialize_room_state(match)

    @database_sync_to_async
    def _attack(self, user, category: str):
        match = Match.objects.get(room_code=self.room_code)
        apply_attack_server(match, user, category)

    @database_sync_to_async
    def _play_card(self, user, entity_id: str):
        match = Match.objects.get(room_code=self.room_code)
        return play_card_server(match, user, entity_id)
