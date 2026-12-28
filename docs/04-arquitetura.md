# 4. Arquitetura

## 4.1 Visão geral

```mermaid
flowchart LR
  subgraph Cliente
    PWA[PWA React + TypeScript]
    SW[Service Worker]
    MOTOR_C[Motor de regras - cópia partilhada]
  end
  subgraph Servidor
    API[API REST - Django REST Framework]
    WS[Canal WebSocket - Django Channels]
    MOTOR_S[Motor de regras - autoridade]
    JOBS[Jobs de ingestão]
  end
  DB[(PostgreSQL)]
  RED[(Redis - canais e cache)]
  EXT[Spotify / YouTube / outras fontes]

  PWA <-->|HTTPS| API
  PWA <-->|WSS| WS
  API --> DB
  WS --> RED
  WS --> MOTOR_S
  API --> MOTOR_S
  MOTOR_S --> DB
  JOBS --> EXT
  JOBS --> DB
  PWA --- SW
```

## 4.2 Camadas

| Camada | Responsabilidade | Tecnologia |
|---|---|---|
| Apresentação | Ecrãs, animações, identidade visual | React, TypeScript, Vite, Tailwind CSS v4 |
| Estado do cliente | Estado da UI e cópia da partida | Zustand (proposta) |
| Motor de regras | Resolver rondas, pontos, eliminação, desempate | TypeScript puro, partilhado (`packages/engine`) |
| API | Autenticação, perfis, coleções, salas | Django + DRF + SimpleJWT |
| Tempo real | Salas, jogadas, eventos | Django Channels, Redis como camada de canais |
| Dados | Catálogo, versões, partidas, resultados | PostgreSQL |
| Ingestão | Recolha de fontes externas | Comandos Django agendados (Celery Beat ou cron, a decidir) |
| PWA | Instalação, cache offline de ativos, manifest | Workbox ou plugin Vite PWA |
| Mobile (futuro) | Empacotar a PWA para Android | Capacitor |

## 4.3 Monorepo proposto

```
hit-clash/
├─ apps/
│  ├─ web/                 # PWA React
│  └─ api/                 # Django (DRF + Channels)
├─ packages/
│  ├─ engine/              # Motor de regras (TypeScript)
│  ├─ shared-types/        # Tipos e contratos partilhados
│  └─ design-tokens/       # Cores, tipografia, espaçamento
├─ ingestion/              # Scripts e jobs de dados
└─ docs/                   # Esta documentação
```

Nota: o motor de regras em TypeScript é usado pelo cliente para pré-visualização. A validação final é sempre feita no servidor.

Se o servidor for Python, o motor precisa de uma versão em Python com testes que comparem os dois (ver secção 4.6).

## 4.4 Fluxo de criação de sala e início de partida

```mermaid
sequenceDiagram
  participant A as Jogador A
  participant B as Jogador B
  participant API as API
  participant WS as Canal WebSocket
  participant M as Motor (servidor)

  A->>API: POST /salas (cria sala)
  API-->>A: código da sala
  A->>WS: liga-se à sala
  B->>API: POST /salas/{código}/entrar
  API-->>B: sala e modos disponíveis
  B->>WS: liga-se à sala
  A->>WS: escolhe modo (X1 ou campo aberto)
  A->>WS: envia mão (7 cartas)
  B->>WS: envia mão (7 cartas)
  WS->>M: valida mãos e cria snapshot
  M-->>WS: partida começa (ronda 1)
  WS-->>A: estado
  WS-->>B: estado
```

## 4.5 Fluxo de uma ronda

```mermaid
sequenceDiagram
  participant Atacante
  participant Outros
  participant WS as Canal WebSocket
  participant M as Motor (servidor)

  Atacante->>WS: escolhe categoria
  WS->>M: valida (é o turno do atacante?)
  Outros->>WS: apresenta carta (1 por jogador)
  WS->>M: valida (carta na mão, não usada)
  M->>M: compara valores na categoria
  M->>M: atribui ponto ao vencedor
  M->>M: se campo aberto, elimina o último
  M-->>WS: resultado da ronda
  WS-->>Atacante: estado
  WS-->>Outros: estado
```

## 4.6 Motor de regras

- Função pura: recebe estado + ação, devolve novo estado e eventos. Sem efeitos secundários.
- Funções principais: `startMatch`, `applyAttack`, `playCard`, `resolveRound`, `eliminate`, `breakTie`, `finishMatch`.
- Testes unitários com casos de regra (empate, eliminação, desempate, tempo esgotado).
- Testes de equivalência entre o motor do cliente e o do servidor, com as mesmas entradas e as mesmas saídas.

## 4.7 Ingestão de dados

```mermaid
flowchart LR
  F1[Spotify] --> J[Job de ingestão]
  F2[YouTube] --> J
  F3[Outras fontes] --> J
  J --> N[Normalização por categoria]
  N --> V[Nova versão do catálogo]
  V --> P[(PostgreSQL)]
  V --> C[Cache de cartas]
```

Passos:
1. Recolher valores brutos (respeitando quotas e termos).
2. Validar (tipos, valores negativos, datas).
3. Gravar valores brutos com fonte e data.
4. Calcular percentis por categoria e versão.
5. Publicar a versão nova. Partidas em curso mantêm a versão antiga.

## 4.8 Escalabilidade e segurança

- Salas em memória do Redis; estado persistido em PostgreSQL a cada ronda.
- Autenticação por JWT com renovação. Ligação WebSocket autenticada com o mesmo token.
- Validação de todas as ações no servidor: turno, carta na mão, categoria válida.
- Limites de taxa para criação de salas e ações por segundo.
- Registos de auditoria para resultados de torneios.

## 4.9 Ambientes

| Ambiente | Uso |
|---|---|
| Local | Desenvolvimento com Docker Compose (PostgreSQL, Redis) |
| Staging | Testes com dados de catálogo reais e utilizadores de teste |
| Produção | Dados e utilizadores reais |
