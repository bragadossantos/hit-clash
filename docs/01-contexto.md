# 1. Contexto

## Visão

Hit Clash é um jogo de cartas sobre música. Os jogadores batem-se com cartas de artistas, álbuns e músicas, usando
atributos reais (paradas, streaming, prémios, recordes, presença em DJ e rádio, visualizações e gostos no YouTube).
O jogo premeia conhecimento musical e discussão sobre "o melhor".

## Problema que resolve

Os fãs de música discutem constantemente quem é o melhor artista, álbum ou carreira. Hit Clash transforma esta
discussão num jogo com regras, pontos e um ranking.

## Princípios

1. **Dados reais e verificáveis.** Cada valor de uma carta tem uma fonte e uma data.
2. **Regras simples, de leitura imediata.** Um jogador percebe a primeira ronda em menos de um minuto.
3. **Estética de qualidade de plataforma de streaming** (ver `08`).
4. **Online primeiro.** O jogo precisa de internet. Não há modo offline.
5. **Autoridade no servidor.** O cliente não decide resultados.
6. **Um só motor de regras** para cliente e servidor, para evitar divergências.

## Público

- Fãs de música que gostam de discutir rankings.
- Jogadores de cartas colecionáveis.
- Comunidades de música, rádios e eventos que queiram torneios (ver `02`, secção Torneios).

## Plataformas

| Fase | Plataforma | Estado |
|---|---|---|
| 1 | PWA (browser, instalável no telemóvel e computador) | Em planeamento |
| 2 | Android (Play Store) via Capacitor, a partir da PWA | Futuro |

## Glossário

| Termo | Significado |
|---|---|
| Carta | Entidade do catálogo (artista, álbum ou música) com atributos |
| Atributo | Valor numérico de uma carta numa categoria (ex.: Streaming) |
| Categoria | Tipo de atributo usado num ataque (ex.: Paradas) |
| Ataque | Categoria escolhida pelo jogador que lança a ronda |
| Ronda | Jogada em que cada jogador apresenta uma carta e todas são comparadas na categoria escolhida |
| Mão | As 7 cartas que um jogador leva para a partida |
| Coleção | Todas as cartas que o jogador possui e pode escolher para a mão |
| Sala | Partida online identificada por um código (ID) |
| X1 | Modo de duas pessoas |
| Campo aberto | Modo de 3 a 5 pessoas |
| Júri | Papel de validação e definição de categorias, usado em torneios |
| Snapshot | Versão congelada dos dados de cartas usada numa partida |
