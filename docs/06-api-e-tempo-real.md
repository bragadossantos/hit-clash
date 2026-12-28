# 6. API e tempo real

Base: `/api/v1`. Autenticação: `Authorization: Bearer <access_token>` (SimpleJWT).

## 6.1 Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/register` | Criar conta |
| POST | `/auth/login` | Obter access e refresh tokens |
| POST | `/auth/refresh` | Renovar access token |
| POST | `/auth/logout` | Invalidar refresh token |

## 6.2 Perfil e coleção

| Método | Rota | Descrição |
|---|---|---|
| GET | `/me` | Perfil do utilizador autenticado |
| PATCH | `/me` | Atualizar nome, avatar, géneros favoritos |
| GET | `/me/collection` | Coleção de cartas |
| POST | `/me/collection` | Adicionar carta à coleção |
| DELETE | `/me/collection/{entity_id}` | Remover carta da coleção |
| GET | `/players/{user_id}` | Perfil público (rating, nível) |

## 6.3 Catálogo

| Método | Rota | Descrição |
|---|---|---|
| GET | `/catalog/entities?kind=&q=&cursor=` | Pesquisa paginada |
| GET | `/catalog/entities/{id}` | Carta com atributos da versão publicada |
| GET | `/catalog/versions/current` | Versão publicada atual |

## 6.4 Salas e partidas

| Método | Rota | Descrição |
|---|---|---|
| POST | `/rooms` | Criar sala. Corpo: `{ "mode": "x1" \| "open_field" }`. Resposta: código |
| GET | `/rooms/{code}` | Estado da sala (lobby) |
| POST | `/rooms/{code}/join` | Entrar na sala |
| POST | `/rooms/{code}/hand` | Enviar mão de 7 cartas (`{ "entity_ids": [...] }`) |
| POST | `/rooms/{code}/leave` | Sair antes de começar |
| GET | `/matches/{id}` | Resultado e histórico de rondas |
| GET | `/me/matches?cursor=` | Histórico do jogador |

## 6.5 Tempo real (WebSocket)

Ligação: `wss://{host}/ws/rooms/{code}/?token=<access_token>`

Formato de mensagem: `{ "type": "...", "payload": { ... }, "ts": "ISO-8601" }`

### Cliente → servidor

| Tipo | Payload | Quando |
|---|---|---|
| `hand.submit` | `{ entity_ids: [7 ids] }` | Confirmar mão |
| `mode.set` | `{ mode }` | Só o criador, no lobby |
| `match.start` | `{}` | Só o criador, com todas as mãos confirmadas |
| `round.attack` | `{ category }` | Atacante, início da ronda |
| `round.play` | `{ entity_id }` | Cada jogador, uma carta por ronda |
| `ping` | `{}` | Manter ligação |

### Servidor → cliente

| Tipo | Payload | Quando |
|---|---|---|
| `room.state` | Estado completo da sala | Ao ligar e em alterações do lobby |
| `match.started` | Versão, ordem de turno, mão de cada jogador (só a própria) | Início |
| `round.started` | Número, atacante, prazo | Início de ronda |
| `round.attack.accepted` | Categoria | Após validação |
| `round.play.accepted` | `{ user_id }` (carta oculta até revelar) | Cada jogada |
| `round.resolved` | Cartas reveladas, valores, vencedor, pontos | Fim de ronda |
| `player.eliminated` | `{ user_id, round }` | Campo aberto |
| `match.finished` | Pontos finais, vencedor, rating | Fim |
| `error` | `{ code, message }` | Ação inválida |
| `pong` | `{}` | Resposta a ping |

### Códigos de erro

| Código | Significado |
|---|---|
| `NOT_YOUR_TURN` | Ação fora do turno |
| `CARD_NOT_IN_HAND` | Carta não está na mão |
| `CARD_ALREADY_PLAYED` | Carta já usada |
| `INVALID_CATEGORY` | Categoria inexistente na versão |
| `ROOM_FULL` | Sala cheia |
| `ROOM_NOT_FOUND` | Código inválido |
| `TIMEOUT` | Prazo da ronda expirou |

## 6.6 Reconexão

- Ao reconectar, o cliente recebe `room.state` com a mão do próprio jogador.
- Jogadas feitas durante a desconexão são mantidas, desde que o jogador volte dentro do período de tolerância (ver `02`, secção 2.11).

## 6.7 Erros da API REST

Formato: `{ "error": { "code": "...", "message": "..." } }`. Códigos HTTP normais: 400, 401, 403, 404, 409, 429, 500.
