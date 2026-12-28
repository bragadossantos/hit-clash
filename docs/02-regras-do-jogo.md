# 2. Regras do jogo

## 2.1 Modos

| Modo | Jogadores | Descrição |
|---|---|---|
| X1 | 2 | Duelo entre dois jogadores, com repertório geral |
| Campo aberto | 3 a 5 | Partida com mais jogadores, com categorias ou desafios |

Limite máximo: **5 jogadores** no campo aberto (facto).

## 2.2 Coleção, baralho e mão

- Cada jogador tem uma **coleção** de cartas (todas as cartas que possui).
- Antes de cada partida, o jogador escolhe **7 cartas** da coleção. Estas cartas são a sua **mão**.
- A mão é apresentada antes da preparação da partida e não muda durante a partida (facto).
- Número padrão de cartas por mão: **7** (facto).

> Proposta: a escolha da mão é livre dentro da coleção, sem sorteio. O sorteio fica como modo alternativo (ver `10`).

## 2.3 Preparação da sala

1. O jogador A cria uma sala e recebe um **código (ID)** de sala.
2. O jogador B introduz o código.
3. A sala propõe o modo: **X1** ou **campo aberto**. Quem cria a sala escolhe.
4. Cada jogador confirma a sua mão.
5. A partida começa.

No campo aberto, o código pode ser partilhado com até 4 outros jogadores (total de 5).

## 2.4 Rondas

- Cada ronda:
  1. O jogador que lança a ronda (**atacante**, por ordem de turno) escolhe uma **categoria de ataque**.
  2. Cada jogador apresenta **uma carta** da sua mão que ainda não foi usada.
  3. As cartas são comparadas na categoria escolhida. O valor mais alto ganha a ronda.
  4. O vencedor da ronda ganha **1 ponto** (proposta, ver `03`).
- Cada jogador tem **7 rondas**, uma por carta. Isto define o limite de rondas (proposta).
- Empate no valor mais alto: aplica-se o desempate (secção 2.6).

## 2.5 Eliminação (campo aberto)

- No fim de cada ronda, o jogador com **menos pontos** é eliminado (facto).
- Um jogador eliminado deixa de jogar e as suas cartas restantes ficam sem efeito.
- Empate no último lugar: aplica-se o desempate (secção 2.6).

> Em aberto: confirmar se a eliminação é para o resto da partida (proposta) ou apenas para a ronda.

## 2.6 Desempate

Proposta, por ordem:
1. Atributo secundário da mesma categoria (ex.: streaming desempata paradas).
2. Ronda extra com cartas novas da mão.
3. Se persistir, o jogador com mais vitórias em rondas anteriores fica à frente.

## 2.7 Vitória

- No **X1**: o jogador com mais pontos ao fim das 7 rondas ganha.
- No **campo aberto**: o jogador com mais pontos ao fim das rondas ganha (facto).
- Em caso de empate final: aplica-se o desempate.

## 2.8 Atributos e categorias por modo

- Modo **clássico**: o atacante escolhe qualquer categoria disponível.
- Modo **desafio por tema**: categoria fixa (ex.: "melhor rapper") ou confronto entre duas entidades (ex.: YouTube vs Current Joy).
- Modo **X1 geral**: sem categorias fixas; o atacante escolhe livremente.

## 2.9 Torneios e júri

- Um **júri** valida resultados, define categorias de desafios e confirma vencedores em torneios.
- Em torneios, quem tiver mais pontos avança ou é declarado vencedor, depois de validado pelo júri (facto).
- Torneios são um módulo posterior (ver `09`).

## 2.10 Ritmo de jogo

- Cada ronda tem um tempo limite para escolher carta e categoria (proposta: 30 segundos).
- Se o tempo esgotar, o sistema escolhe a primeira carta disponível e a primeira categoria da lista (proposta).

## 2.11 Online

- O jogo requer ligação à internet durante toda a partida.
- Se a ligação cair, o jogador tem um período para voltar (proposta: 60 segundos) antes de ser considerado desligado.
