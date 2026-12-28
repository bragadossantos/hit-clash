# Hit Clash

Jogo de cartas online sobre música, onde os jogadores disputam partidas usando cartas de **artistas**, **álbuns** e **músicas** com atributos baseados em dados reais (paradas, streaming, prémios, recordes, presença em DJ e rádio, visualizações e gostos no YouTube).

## Plataformas

| Fase | Plataforma | Estado |
|---|---|---|
| 1 | PWA (browser, instalável no telemóvel e computador) | Em planeamento |
| 2 | Android (Play Store) via Capacitor | Futuro |

## Princípios

- **Dados reais e verificáveis** — cada valor de carta tem fonte e data.
- **Regras simples e imediatas** — leitura rápida desde a primeira ronda.
- **Online primeiro** — partidas em tempo real com autoridade no servidor.
- **Motor de regras único** — partilhado entre cliente e servidor.

## Documentação

Toda a documentação do projeto encontra-se na pasta [`docs/`](docs/README.md):

| Ficheiro | Conteúdo |
|---|---|
| [`docs/01-contexto.md`](docs/01-contexto.md) | Visão, público, glossário |
| [`docs/02-regras-do-jogo.md`](docs/02-regras-do-jogo.md) | Modos, baralho, rondas, eliminação, vitória |
| [`docs/03-atributos-e-pontuacao.md`](docs/03-atributos-e-pontuacao.md) | Atributos das cartas, normalização e fontes |
| [`docs/04-arquitetura.md`](docs/04-arquitetura.md) | Arquitetura lógica e técnica, componentes, fluxos |
| [`docs/05-modelo-de-dados.md`](docs/05-modelo-de-dados.md) | Entidades e esquema da base de dados |
| [`docs/06-api-e-tempo-real.md`](docs/06-api-e-tempo-real.md) | Endpoints REST e mensagens WebSocket |
| [`docs/07-integracoes-externas.md`](docs/07-integracoes-externas.md) | Spotify, YouTube, outras APIs, regras de uso |
| [`docs/08-perfis-acessos-e-identidade-visual.md`](docs/08-perfis-acessos-e-identidade-visual.md) | Perfis, papéis, permissões, identidade visual |
| [`docs/09-roadmap.md`](docs/09-roadmap.md) | Fases de entrega |
| [`docs/10-questoes-em-aberto.md`](docs/10-questoes-em-aberto.md) | Decisões que ainda faltam |
| [`docs/skills/SKILL.md`](docs/skills/SKILL.md) | Skill para agentes que trabalhem no projeto |

## Estrutura do monorepo (Fase 0)

```text
hit-clash/
├─ apps/
│  ├─ web/                 # PWA React + TypeScript + Vite
│  └─ api/                 # Backend Django (a iniciar na Fase 1)
├─ packages/
│  ├─ engine/              # Motor de regras puro (TypeScript) + testes Vitest
│  ├─ shared-types/        # Tipos e contratos partilhados
│  └─ design-tokens/       # Variáveis CSS e constantes TypeScript
├─ ingestion/              # Jobs de ingestão de dados (Fase 1+)
├─ docs/                   # Documentação do projeto
└─ docker-compose.yml      # PostgreSQL 16 + Redis 7
```

## Como executar localmente

```bash
# Instalar dependências do monorepo
npm install

# Compilar todos os pacotes e a PWA
npm run build

# Verificar tipos (TypeScript)
npm run typecheck

# Executar testes unitários do motor de regras
npm test

# Arrancar a PWA em desenvolvimento
npm run dev

# Subir PostgreSQL e Redis com Docker
docker compose up -d
```

## Fluxo Git e contribuição

- `main`: branch de **release** (apenas via PR).
- `develop`: branch de **desenvolvimento e integração**.
- Cada tarefa/PR é feita numa branch própria (`feat/`, `fix/`, `docs/`, `chore/`, etc.).

Consulte todas as regras em [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Roadmap resumido

1. **Fase 0 — Fundação**: monorepo, Docker Compose, CI, motor de regras e design tokens.
2. **Fase 1 — Catálogo e perfis**: modelo de dados, autenticação, coleção e ingestão de dados.
3. **Fase 2 — Jogo local**: validação de regras e interface (X1 local).
4. **Fase 3 — Online**: salas com código, WebSocket, X1 e campo aberto (3 a 5 jogadores).
5. **Fase 4 — PWA em produção**: manifest, service worker, monitorização e testes de carga.
6. **Fase 5 — Torneios e júri**: criação de torneios, validação e auditoria.
7. **Fase 6 — Android**: empacotamento via Capacitor para Play Store.
8. **Fase 7 — Expansão**: novas categorias, pesos e desafios temáticos.
