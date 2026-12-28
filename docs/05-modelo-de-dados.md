# 5. Modelo de dados

Esquema lógico em PostgreSQL. Nomes em inglês no código, descrições em português nesta documentação.

## 5.1 Catálogo

```sql
CREATE TABLE entity (
  id            UUID PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('artist','album','track')),
  name          TEXT NOT NULL,
  parent_id     UUID REFERENCES entity(id),      -- música -> álbum, álbum -> artista
  image_url     TEXT,                             -- ver 07: uso de imagens
  external_ids  JSONB NOT NULL DEFAULT '{}'       -- {"spotify": "...", "youtube": "..."}
);

CREATE TABLE catalog_version (
  id            UUID PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  status        TEXT NOT NULL CHECK (status IN ('draft','published','retired'))
);

CREATE TABLE raw_stat (                           -- valor de origem, nunca apagado
  id            BIGSERIAL PRIMARY KEY,
  entity_id     UUID NOT NULL REFERENCES entity(id),
  category      TEXT NOT NULL,                    -- paradas, streaming, video, premios...
  attribute     TEXT NOT NULL,                    -- ex.: youtube_views
  value         NUMERIC NOT NULL,
  source        TEXT NOT NULL,                    -- spotify, youtube, ...
  collected_at  TIMESTAMPTZ NOT NULL,
  version_id    UUID NOT NULL REFERENCES catalog_version(id)
);

CREATE TABLE card_value (                         -- valor normalizado por versão
  version_id    UUID NOT NULL REFERENCES catalog_version(id),
  entity_id     UUID NOT NULL REFERENCES entity(id),
  category      TEXT NOT NULL,
  normalized    NUMERIC(5,2) NOT NULL CHECK (normalized BETWEEN 0 AND 100),
  PRIMARY KEY (version_id, entity_id, category)
);
```

## 5.2 Jogadores e coleções

```sql
CREATE TABLE app_user (
  id            UUID PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player','jury','organizer','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profile (
  user_id       UUID PRIMARY KEY REFERENCES app_user(id),
  display_name  TEXT NOT NULL,
  avatar_url    TEXT,
  favorite_genres TEXT[] DEFAULT '{}',            -- usado para a música de fundo
  rating        INTEGER NOT NULL DEFAULT 1000,
  tier          TEXT NOT NULL DEFAULT 'bronze'
);

CREATE TABLE collection_card (                    -- coleção do jogador
  user_id       UUID NOT NULL REFERENCES app_user(id),
  entity_id     UUID NOT NULL REFERENCES entity(id),
  acquired_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entity_id)
);
```

## 5.3 Partidas

```sql
CREATE TABLE match (
  id              UUID PRIMARY KEY,
  room_code       TEXT UNIQUE NOT NULL,
  mode            TEXT NOT NULL CHECK (mode IN ('x1','open_field','tournament')),
  status          TEXT NOT NULL CHECK (status IN ('lobby','playing','finished','abandoned')),
  version_id      UUID NOT NULL REFERENCES catalog_version(id),   -- snapshot de dados
  rounds_total    INTEGER NOT NULL DEFAULT 7,
  created_by      UUID NOT NULL REFERENCES app_user(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at     TIMESTAMPTZ
);

CREATE TABLE match_player (
  match_id        UUID NOT NULL REFERENCES match(id),
  user_id         UUID NOT NULL REFERENCES app_user(id),
  seat            INTEGER NOT NULL,               -- ordem de turno
  points          INTEGER NOT NULL DEFAULT 0,
  eliminated_in   INTEGER,                        -- nº da ronda em que saiu, se saiu
  PRIMARY KEY (match_id, user_id)
);

CREATE TABLE match_hand (                         -- mão de 7 cartas, fixa na partida
  match_id        UUID NOT NULL REFERENCES match(id),
  user_id         UUID NOT NULL REFERENCES app_user(id),
  entity_id       UUID NOT NULL REFERENCES entity(id),
  PRIMARY KEY (match_id, user_id, entity_id)
);

CREATE TABLE round (
  match_id        UUID NOT NULL REFERENCES match(id),
  number          INTEGER NOT NULL,
  attacker_id     UUID NOT NULL REFERENCES app_user(id),
  category        TEXT NOT NULL,
  winner_id       UUID REFERENCES app_user(id),   -- NULL se empate sem desempate ainda
  tiebreak        BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (match_id, number)
);

CREATE TABLE round_play (
  match_id        UUID NOT NULL,
  round_number    INTEGER NOT NULL,
  user_id         UUID NOT NULL REFERENCES app_user(id),
  entity_id       UUID NOT NULL REFERENCES entity(id),
  value           NUMERIC(5,2) NOT NULL,          -- valor normalizado usado na ronda
  PRIMARY KEY (match_id, round_number, user_id),
  FOREIGN KEY (match_id, round_number) REFERENCES round(match_id, number)
);
```

## 5.4 Torneios e júri

```sql
CREATE TABLE tournament (
  id              UUID PRIMARY KEY,
  name            TEXT NOT NULL,
  organizer_id    UUID NOT NULL REFERENCES app_user(id),
  starts_at       TIMESTAMPTZ,
  status          TEXT NOT NULL CHECK (status IN ('draft','open','running','closed'))
);

CREATE TABLE jury_decision (                      -- validação de resultados
  id              UUID PRIMARY KEY,
  match_id        UUID NOT NULL REFERENCES match(id),
  jury_user_id    UUID NOT NULL REFERENCES app_user(id),
  decision        TEXT NOT NULL CHECK (decision IN ('approved','rejected','contested')),
  note            TEXT,
  decided_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## 5.5 Regras de integridade

- Uma carta só pode estar na mão de um jogador por partida.
- Uma carta só pode ser jogada uma vez por partida por jogador.
- A categoria de uma ronda tem de existir na versão do catálogo da partida.
- Uma partida só muda de versão de catálogo na criação.
- Resultados de torneio só são finais depois de `jury_decision` aprovada.
