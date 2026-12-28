# 3. Atributos e pontuação

## 3.1 Categorias

Cada carta tem atributos agrupados em categorias. Uma categoria pode ser escolhida como ataque.

| Categoria | Atributos (exemplos) | Fonte principal |
|---|---|---|
| Paradas | Melhor posição no ano, semanas no top, nº de temas no top | Ranking de paradas (fonte a definir, ver `07`) |
| Streaming | Popularidade (0–100), ouvintes mensais | Spotify Web API |
| Vídeo | Visualizações totais, gostos, comentários | YouTube Data API v3 |
| Prémios | Prémios ganhos, nomeações | Registos oficiais de prémios (fonte a definir) |
| Recordes | Recordes de vendas, primeiros lugares em rankings | Fonte a definir |
| Marca | Alcance, colaborações, presença em campanhas | Fonte a definir |
| DJ e rádio | Presença em sets e rotações de rádio | Fonte a definir |

Categorias e atributos podem ser acrescentados sem alterar o motor de jogo (ver `05`).

## 3.2 Valores de origem

Cada atributo é guardado com:
- o **valor bruto** (ex.: 14 Grammys, 88 de popularidade);
- a **fonte**;
- a **data de recolha**;
- a **versão** do snapshot de dados.

Nunca se apaga um valor de origem. Se a fonte mudar, cria-se uma nova versão.

## 3.3 Normalização

Os valores brutos não são comparáveis entre categorias (Grammys e visualizações). Proposta:

**Percentil dentro da categoria e da versão.**

```
valor_normalizado = 100 × (nº de cartas com valor inferior ou igual) / (nº total de cartas com esse atributo)
```

- Escala de 0 a 100.
- Robusto a valores extremos (um recorde enorme não esmaga as restantes cartas).
- Cartas sem valor num atributo recebem **0** nessa categoria. Se a ausência de dado for injusta, pode excluir-se a carta da categoria.

Alternativa para revisão: escala logarítmica para visualizações e streams.

## 3.4 Pontos de uma carta

- Cada carta tem um valor por categoria (0 a 100).
- O **poder total** de uma carta (para ordenar a coleção, não para jogar) é a média das categorias com dados.
- Não há peso diferente por categoria na versão inicial. Pesos podem ser introduzidos numa versão futura.

## 3.5 Pontos de ronda e de partida

- Ronda: a carta com valor mais alto na categoria escolhida ganha a ronda.
- **Proposta:** o vencedor da ronda recebe **1 ponto**.
- Partida: soma dos pontos de rondas ganhas.

> Alternativa em aberto: pontos iguais à diferença entre os valores normalizados. Ver `10`.

## 3.6 Ratings e níveis (perfil)

- Cada jogador tem um **rating** que sobe e desce com os resultados, estilo Elo.
- Proposta de níveis: Bronze, Prata, Ouro, Platina, Diamante, Mestre.
- Os limiares de cada nível são definidos depois de haver dados de jogo.

## 3.7 Atualização dos dados

- Os valores são recolhidos por um **job de ingestão** (ver `04`).
- Cada ingestão cria uma nova **versão do catálogo**.
- Partidas em curso usam a versão com que começaram.
- Frequência proposta: diária para visualizações e streaming; semanal ou mensal para paradas e prémios.
