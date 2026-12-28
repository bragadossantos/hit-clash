---
name: hit-clash
description: Trabalhar no projeto Hit Clash, um jogo de cartas online sobre música (PWA React + Django). Usar para regras do jogo, motor de regras, atributos e pontuação, API e WebSocket, modelo de dados, integrações Spotify e YouTube, identidade visual e roadmap.
---

# Skill: Hit Clash

## Quando usar

- Alterar ou criar regras do jogo (rondas, eliminação, desempate, vitória).
- Implementar o motor de regras em `packages/engine`.
- Criar ou alterar endpoints REST ou mensagens WebSocket.
- Mudar o modelo de dados ou criar migrações.
- Integrar Spotify, YouTube ou outra fonte de dados.
- Criar componentes de interface seguindo a identidade visual.

## Antes de começar

1. Ler `README.md` e `02-regras-do-jogo.md`.
2. Confirmar se a tarefa toca numa decisão listada em `10-questoes-em-aberto.md`. Se tocar, não inventar: perguntar ou seguir a proposta marcada e assinalá-la.
3. Para integrações, ler `07-integracoes-externas.md` e confirmar os termos de uso atuais da fonte.

## Regras de trabalho

- **Não inventar dados nem regras.** Se a documentação não diz, perguntar ou marcar como proposta.
- **Regras só no motor.** Nenhuma regra de jogo em componentes de interface nem em views.
- **Servidor decide.** Validar turno, mão, categoria e carta em todas as ações.
- **Snapshot.** Uma partida usa sempre a versão de catálogo com que começou.
- **Valores de origem não se apagam.** Mudanças criam nova versão.
- **Testes primeiro para regras.** Cada regra tem pelo menos um teste de caso normal e um de limite.
- **Português europeu** em textos de interface e documentação. Código e identificadores em inglês.

## Checklist por tipo de tarefa

### Regra nova ou alterada
- [ ] Atualizar `02-regras-do-jogo.md`.
- [ ] Atualizar `motor` com função pura.
- [ ] Testes: empate, eliminação, desempate, tempo esgotado.
- [ ] Teste de equivalência cliente/servidor.

### Endpoint ou mensagem WebSocket
- [ ] Atualizar `06-api-e-tempo-real.md`.
- [ ] Validação no servidor e código de erro definido.
- [ ] Teste de autorização (quem pode chamar).

### Dados ou integração
- [ ] Termos de uso verificados e registados.
- [ ] Fonte e data guardadas em `raw_stat`.
- [ ] Quotas e falhas tratadas.
- [ ] Nova versão de catálogo criada; versão antiga preservada.

### Interface
- [ ] Usar design tokens de `packages/design-tokens`.
- [ ] Contraste WCAG AA e alvos de toque de 44 px.
- [ ] Respeitar `prefers-reduced-motion`.
- [ ] Vitória e derrota não dependem só de cor.

## Glossário rápido

Carta, atributo, categoria, ataque, ronda, mão, coleção, sala, X1, campo aberto, júri, snapshot. Definições em `01-contexto.md`.

## Erros comuns a evitar

- Calcular pontos no cliente e aceitá-los no servidor.
- Usar valores brutos de categorias diferentes na mesma comparação (usar sempre o normalizado).
- Esquecer que a carta jogada fica usada para o resto da partida.
- Mostrar a mão de um adversário antes da revelação.
- Guardar chaves de API ou tokens no código.
