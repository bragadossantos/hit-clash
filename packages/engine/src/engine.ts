import {
  DEFAULT_MATCH_CONFIG,
  EngineError,
  SECONDARY_TIE_BREAK_CATEGORY,
  type Card,
  type CategoryId,
  type EngineOutput,
  type GameMode,
  type MatchAction,
  type MatchConfig,
  type MatchEvent,
  type MatchState,
  type Player,
  type RoundPlay,
  type RoundResult,
  type TieBreakResult,
} from '@hit-clash/shared-types';

export interface StartMatchPlayerInput {
  id: string;
  displayName: string;
  hand: Card[];
}

export interface StartMatchParams {
  id: string;
  mode: GameMode;
  snapshotVersion: string;
  players: StartMatchPlayerInput[];
  firstAttackerId?: string;
  config?: Partial<MatchConfig>;
}

export interface EliminationResult {
  players: Player[];
  eliminatedPlayerId: string | null;
}

function getStatValue(card: Card, category: CategoryId): number {
  return card.stats[category] ?? 0;
}

export function getActivePlayers(state: MatchState): Player[] {
  return state.players.filter((player) => !player.eliminated);
}

export function getUnusedCards(player: Player): Card[] {
  const used = new Set(player.usedCardIds);
  return player.hand.filter((card) => !used.has(card.id));
}

export function getCurrentAttackerId(state: MatchState): string {
  const attackerId = state.attackerOrder[state.attackerIndex];
  if (!attackerId) {
    throw new EngineError('PLAYER_NOT_FOUND', 'Nenhum atacante ativo encontrado.');
  }
  return attackerId;
}

function findPlayer(players: Player[], playerId: string): Player {
  const player = players.find((p) => p.id === playerId);
  if (!player) {
    throw new EngineError('PLAYER_NOT_FOUND', `Jogador "${playerId}" não encontrado.`);
  }
  return player;
}

function getEligiblePlayerIds(state: MatchState): string[] {
  if (state.phase === 'extra_round' && state.pendingTiePlayerIds.length > 0) {
    return state.pendingTiePlayerIds;
  }
  return getActivePlayers(state).map((p) => p.id);
}

function nextActiveAttackerIndex(
  attackerOrder: string[],
  currentIndex: number,
  players: Player[],
): number {
  const total = attackerOrder.length;
  for (let offset = 1; offset <= total; offset += 1) {
    const candidateIndex = (currentIndex + offset) % total;
    const candidateId = attackerOrder[candidateIndex];
    const candidate = players.find((p) => p.id === candidateId);
    if (candidate && !candidate.eliminated) {
      return candidateIndex;
    }
  }
  return currentIndex;
}

/**
 * Inicia uma nova partida com validação de número de jogadores e mãos.
 * Função pura: devolve estado inicial e evento MATCH_STARTED.
 */
export function startMatch(params: StartMatchParams): EngineOutput {
  const config: MatchConfig = {
    ...DEFAULT_MATCH_CONFIG,
    ...params.config,
  };

  if (params.mode === 'x1' && params.players.length !== 2) {
    throw new EngineError(
      'INVALID_PLAYER_COUNT',
      `Modo X1 requer exatamente 2 jogadores (recebidos: ${params.players.length}).`,
    );
  }

  if (
    params.mode === 'open_field' &&
    (params.players.length < config.minOpenFieldPlayers ||
      params.players.length > config.maxOpenFieldPlayers)
  ) {
    throw new EngineError(
      'INVALID_PLAYER_COUNT',
      `Modo campo aberto requer entre ${config.minOpenFieldPlayers} e ${config.maxOpenFieldPlayers} jogadores (recebidos: ${params.players.length}).`,
    );
  }

  const players: Player[] = params.players.map((input) => {
    if (input.hand.length !== config.handSize) {
      throw new EngineError(
        'INVALID_HAND_SIZE',
        `O jogador "${input.displayName}" deve ter exatamente ${config.handSize} cartas na mão.`,
      );
    }

    const seen = new Set<string>();
    for (const card of input.hand) {
      if (seen.has(card.id)) {
        throw new EngineError(
          'DUPLICATE_CARD_IN_HAND',
          `A carta "${card.id}" está repetida na mão de "${input.displayName}".`,
        );
      }
      seen.add(card.id);
    }

    return {
      id: input.id,
      displayName: input.displayName,
      hand: input.hand.map((card) => ({ ...card, stats: { ...card.stats } })),
      usedCardIds: [],
      score: 0,
      roundWins: 0,
      eliminated: false,
      eliminatedAtRound: null,
    };
  });

  const attackerOrder = players.map((p) => p.id);
  let attackerIndex = 0;

  if (params.firstAttackerId) {
    const idx = attackerOrder.indexOf(params.firstAttackerId);
    if (idx === -1) {
      throw new EngineError(
        'PLAYER_NOT_FOUND',
        `Primeiro atacante "${params.firstAttackerId}" não pertence à partida.`,
      );
    }
    attackerIndex = idx;
  }

  const hasFixedCategory = Boolean(config.fixedCategory);
  if (hasFixedCategory && config.fixedCategory && !config.availableCategories.includes(config.fixedCategory)) {
    throw new EngineError(
      'INVALID_CATEGORY',
      `A categoria fixa "${config.fixedCategory}" não está nas categorias disponíveis.`,
    );
  }

  const firstAttackerId = attackerOrder[attackerIndex]!;
  const state: MatchState = {
    id: params.id,
    mode: params.mode,
    snapshotVersion: params.snapshotVersion,
    config,
    players,
    roundNumber: 1,
    attackerOrder,
    attackerIndex,
    currentCategory: config.fixedCategory ?? null,
    currentPlays: {},
    phase: hasFixedCategory ? 'waiting_cards' : 'waiting_attack',
    history: [],
    winnerIds: [],
    pendingTiePlayerIds: [],
  };

  return {
    state,
    events: [
      {
        type: 'MATCH_STARTED',
        matchId: state.id,
        mode: state.mode,
        snapshotVersion: state.snapshotVersion,
        firstAttackerId,
      },
    ],
  };
}

/**
 * Define a categoria de ataque da ronda atual (apenas o atacante do turno).
 */
export function applyAttack(
  state: MatchState,
  playerId: string,
  category: CategoryId,
): EngineOutput {
  if (state.phase === 'finished') {
    throw new EngineError('MATCH_ALREADY_FINISHED', 'A partida já terminou.');
  }
  if (state.phase !== 'waiting_attack') {
    throw new EngineError('INVALID_PHASE', `Não é possível escolher ataque na fase "${state.phase}".`);
  }

  const attackerId = getCurrentAttackerId(state);
  if (playerId !== attackerId) {
    throw new EngineError('NOT_ATTACKER', `Apenas o atacante "${attackerId}" pode escolher a categoria.`);
  }

  const attacker = findPlayer(state.players, playerId);
  if (attacker.eliminated) {
    throw new EngineError('PLAYER_ELIMINATED', 'Um jogador eliminado não pode atacar.');
  }

  if (!state.config.availableCategories.includes(category)) {
    throw new EngineError('INVALID_CATEGORY', `A categoria "${category}" não está disponível nesta partida.`);
  }

  const nextState: MatchState = {
    ...state,
    currentCategory: category,
    phase: 'waiting_cards',
  };

  return {
    state: nextState,
    events: [
      {
        type: 'ATTACK_CHOSEN',
        roundNumber: state.roundNumber,
        attackerId: playerId,
        category,
      },
    ],
  };
}

/**
 * Regista a carta apresentada por um jogador na ronda atual.
 */
export function playCard(state: MatchState, playerId: string, cardId: string): EngineOutput {
  if (state.phase === 'finished') {
    throw new EngineError('MATCH_ALREADY_FINISHED', 'A partida já terminou.');
  }
  if (state.phase !== 'waiting_cards' && state.phase !== 'extra_round') {
    throw new EngineError('INVALID_PHASE', `Não é possível jogar uma carta na fase "${state.phase}".`);
  }

  const player = findPlayer(state.players, playerId);
  if (player.eliminated) {
    throw new EngineError('PLAYER_ELIMINATED', `O jogador "${playerId}" já foi eliminado.`);
  }

  const eligibleIds = getEligiblePlayerIds(state);
  if (!eligibleIds.includes(playerId)) {
    throw new EngineError('INVALID_PHASE', `O jogador "${playerId}" não participa nesta ronda extra.`);
  }

  if (state.currentPlays[playerId]) {
    throw new EngineError('ALREADY_PLAYED_THIS_ROUND', `O jogador "${playerId}" já jogou nesta ronda.`);
  }

  const card = player.hand.find((c) => c.id === cardId);
  if (!card) {
    throw new EngineError('CARD_NOT_IN_HAND', `A carta "${cardId}" não está na mão do jogador.`);
  }

  if (player.usedCardIds.includes(cardId)) {
    throw new EngineError('CARD_ALREADY_USED', `A carta "${cardId}" já foi usada numa ronda anterior.`);
  }

  const nextState: MatchState = {
    ...state,
    currentPlays: {
      ...state.currentPlays,
      [playerId]: cardId,
    },
  };

  return {
    state: nextState,
    events: [
      {
        type: 'CARD_PLAYED',
        roundNumber: state.roundNumber,
        playerId,
        cardId,
      },
    ],
  };
}

/**
 * Aplica a ordem de desempate proposta (docs/02-regras-do-jogo.md secção 2.6):
 * 1. Atributo secundário da mesma categoria.
 * 2. Ronda extra com cartas novas da mão (se todos os empatados tiverem cartas disponíveis).
 * 3. Mais vitórias em rondas anteriores.
 */
export function breakTie(
  players: Player[],
  tiedPlayerIds: string[],
  category: CategoryId,
  options: {
    cardsByPlayerId?: Record<string, Card>;
    allowExtraRound?: boolean;
  } = {},
): TieBreakResult {
  if (tiedPlayerIds.length <= 1) {
    return { winners: [...tiedPlayerIds], method: 'none' };
  }

  // 1. Atributo secundário
  const secondaryCategory = SECONDARY_TIE_BREAK_CATEGORY[category];
  if (secondaryCategory && options.cardsByPlayerId) {
    let bestValue = -Infinity;
    let bestPlayers: string[] = [];

    for (const id of tiedPlayerIds) {
      const card = options.cardsByPlayerId[id];
      const value = card ? getStatValue(card, secondaryCategory) : 0;
      if (value > bestValue) {
        bestValue = value;
        bestPlayers = [id];
      } else if (value === bestValue) {
        bestPlayers.push(id);
      }
    }

    if (bestPlayers.length === 1) {
      return {
        winners: bestPlayers,
        method: 'secondary_category',
        secondaryCategory,
      };
    }
  }

  // 2. Ronda extra (apenas se permitido e todos tiverem pelo menos 1 carta por usar além da atual)
  if (options.allowExtraRound) {
    const canAllPlayExtra = tiedPlayerIds.every((id) => {
      const player = players.find((p) => p.id === id);
      return player ? getUnusedCards(player).length > 0 : false;
    });

    if (canAllPlayExtra) {
      return {
        winners: [...tiedPlayerIds],
        method: 'extra_round',
      };
    }
  }

  // 3. Mais vitórias em rondas anteriores
  let maxWins = -Infinity;
  let winLeaders: string[] = [];

  for (const id of tiedPlayerIds) {
    const player = players.find((p) => p.id === id);
    const wins = player ? player.roundWins : 0;
    if (wins > maxWins) {
      maxWins = wins;
      winLeaders = [id];
    } else if (wins === maxWins) {
      winLeaders.push(id);
    }
  }

  if (winLeaders.length === 1) {
    return {
      winners: winLeaders,
      method: 'previous_round_wins',
    };
  }

  return {
    winners: winLeaders,
    method: 'unresolved',
  };
}

/**
 * Elimina o jogador com menos pontos no campo aberto.
 * Em empate no último lugar, desempata por menos vitórias de ronda e depois pelo menor valor jogado na ronda.
 */
export function eliminate(
  players: Player[],
  roundNumber: number,
  category: CategoryId,
  roundPlays: RoundPlay[],
): EliminationResult {
  const active = players.filter((p) => !p.eliminated);
  if (active.length <= 1) {
    return { players: players.map((p) => ({ ...p })), eliminatedPlayerId: null };
  }

  let minScore = Infinity;
  let lowest: Player[] = [];

  for (const player of active) {
    if (player.score < minScore) {
      minScore = player.score;
      lowest = [player];
    } else if (player.score === minScore) {
      lowest.push(player);
    }
  }

  let victimId: string;
  if (lowest.length === 1) {
    victimId = lowest[0]!.id;
  } else {
    // Desempate no último lugar: menos vitórias em rondas anteriores
    let minWins = Infinity;
    let lowestWins: Player[] = [];
    for (const player of lowest) {
      if (player.roundWins < minWins) {
        minWins = player.roundWins;
        lowestWins = [player];
      } else if (player.roundWins === minWins) {
        lowestWins.push(player);
      }
    }

    if (lowestWins.length === 1) {
      victimId = lowestWins[0]!.id;
    } else {
      // Último critério: menor valor jogado na ronda atual
      const playMap = new Map(roundPlays.map((p) => [p.playerId, p.value]));
      const sorted = [...lowestWins].sort((a, b) => {
        const valA = playMap.get(a.id) ?? 0;
        const valB = playMap.get(b.id) ?? 0;
        if (valA !== valB) return valA - valB;
        return a.id.localeCompare(b.id);
      });
      void category;
      victimId = sorted[0]!.id;
    }
  }

  const nextPlayers = players.map((p) =>
    p.id === victimId
      ? {
          ...p,
          eliminated: true,
          eliminatedAtRound: roundNumber,
        }
      : { ...p },
  );

  return {
    players: nextPlayers,
    eliminatedPlayerId: victimId,
  };
}

/**
 * Termina a partida e calcula o(s) vencedor(es) final(is).
 */
export function finishMatch(state: MatchState): EngineOutput {
  if (state.phase === 'finished') {
    return { state, events: [] };
  }

  const candidates = getActivePlayers(state);
  const pool = candidates.length > 0 ? candidates : state.players;

  let maxScore = -Infinity;
  let leaders: string[] = [];

  for (const player of pool) {
    if (player.score > maxScore) {
      maxScore = player.score;
      leaders = [player.id];
    } else if (player.score === maxScore) {
      leaders.push(player.id);
    }
  }

  let tieBreakMethod: TieBreakResult['method'] = 'none';
  if (leaders.length > 1) {
    const tieCategory = state.currentCategory ?? state.config.availableCategories[0] ?? 'streaming';
    const tieResult = breakTie(state.players, leaders, tieCategory, { allowExtraRound: false });
    leaders = tieResult.winners;
    tieBreakMethod = tieResult.method;
  }

  const finishedState: MatchState = {
    ...state,
    phase: 'finished',
    winnerIds: leaders,
    pendingTiePlayerIds: [],
  };

  return {
    state: finishedState,
    events: [
      {
        type: 'MATCH_FINISHED',
        winnerIds: leaders,
        tieBreakMethod,
      },
    ],
  };
}

/**
 * Resolve a ronda atual assim que todos os jogadores elegíveis apresentarem uma carta.
 */
export function resolveRound(state: MatchState): EngineOutput {
  if (state.phase === 'finished') {
    throw new EngineError('MATCH_ALREADY_FINISHED', 'A partida já terminou.');
  }
  if (state.phase !== 'waiting_cards' && state.phase !== 'extra_round') {
    throw new EngineError('INVALID_PHASE', `Não é possível resolver a ronda na fase "${state.phase}".`);
  }
  if (!state.currentCategory) {
    throw new EngineError('INVALID_CATEGORY', 'Nenhuma categoria selecionada para a ronda.');
  }

  const category = state.currentCategory;
  const eligibleIds = getEligiblePlayerIds(state);
  for (const id of eligibleIds) {
    if (!state.currentPlays[id]) {
      throw new EngineError('ROUND_NOT_READY', `O jogador "${id}" ainda não jogou uma carta.`);
    }
  }

  const isExtraRound = state.phase === 'extra_round';
  const cardsByPlayerId: Record<string, Card> = {};
  const plays: RoundPlay[] = [];

  for (const id of eligibleIds) {
    const player = findPlayer(state.players, id);
    const cardId = state.currentPlays[id]!;
    const card = player.hand.find((c) => c.id === cardId)!;
    cardsByPlayerId[id] = card;
    plays.push({
      playerId: id,
      cardId,
      value: getStatValue(card, category),
    });
  }

  // Marcar cartas como usadas
  let nextPlayers: Player[] = state.players.map((player) => {
    const playedCardId = state.currentPlays[player.id];
    if (!playedCardId) {
      return { ...player };
    }
    return {
      ...player,
      usedCardIds: [...player.usedCardIds, playedCardId],
    };
  });

  // Determinar maior valor
  let maxValue = -Infinity;
  let highestIds: string[] = [];
  for (const play of plays) {
    if (play.value > maxValue) {
      maxValue = play.value;
      highestIds = [play.playerId];
    } else if (play.value === maxValue) {
      highestIds.push(play.playerId);
    }
  }

  const events: MatchEvent[] = [];
  let tieBreak: TieBreakResult = { winners: highestIds, method: 'none' };

  if (highestIds.length > 1) {
    tieBreak = breakTie(nextPlayers, highestIds, category, {
      cardsByPlayerId,
      allowExtraRound: true,
    });

    if (tieBreak.method === 'extra_round') {
      const extraState: MatchState = {
        ...state,
        players: nextPlayers,
        currentPlays: {},
        phase: 'extra_round',
        pendingTiePlayerIds: tieBreak.winners,
      };
      events.push({
        type: 'EXTRA_ROUND_REQUIRED',
        roundNumber: state.roundNumber,
        tiedPlayerIds: tieBreak.winners,
        category,
      });
      return { state: extraState, events };
    }
  }

  const winnerId = tieBreak.winners.length === 1 ? tieBreak.winners[0]! : null;

  if (winnerId) {
    nextPlayers = nextPlayers.map((player) =>
      player.id === winnerId
        ? {
            ...player,
            score: player.score + state.config.pointsPerRoundWin,
            roundWins: player.roundWins + 1,
          }
        : player,
    );
  }

  let eliminatedPlayerId: string | null = null;
  if (state.mode === 'open_field' && state.config.eliminateForRestOfMatch) {
    const activeCount = nextPlayers.filter((p) => !p.eliminated).length;
    if (activeCount > 1) {
      const elimination = eliminate(nextPlayers, state.roundNumber, category, plays);
      nextPlayers = elimination.players;
      eliminatedPlayerId = elimination.eliminatedPlayerId;
      if (eliminatedPlayerId) {
        events.push({
          type: 'PLAYER_ELIMINATED',
          roundNumber: state.roundNumber,
          playerId: eliminatedPlayerId,
        });
      }
    }
  }

  const roundResult: RoundResult = {
    roundNumber: state.roundNumber,
    attackerId: getCurrentAttackerId(state),
    category,
    plays,
    winnerId,
    tieBreak,
    eliminatedPlayerId,
    isExtraRound,
  };

  events.push({ type: 'ROUND_RESOLVED', result: roundResult });

  const remainingActive = nextPlayers.filter((p) => !p.eliminated);
  const reachedMaxRounds = state.roundNumber >= state.config.maxRounds;
  const anyActiveOutOfCards = remainingActive.some((p) => getUnusedCards(p).length === 0);

  const interimState: MatchState = {
    ...state,
    players: nextPlayers,
    currentPlays: {},
    pendingTiePlayerIds: [],
    history: [...state.history, roundResult],
  };

  if (remainingActive.length <= 1 || reachedMaxRounds || anyActiveOutOfCards) {
    const finished = finishMatch(interimState);
    return {
      state: finished.state,
      events: [...events, ...finished.events],
    };
  }

  const nextAttackerIndex = nextActiveAttackerIndex(
    state.attackerOrder,
    state.attackerIndex,
    nextPlayers,
  );
  const fixedCategory = state.config.fixedCategory;

  const nextState: MatchState = {
    ...interimState,
    roundNumber: state.roundNumber + 1,
    attackerIndex: nextAttackerIndex,
    currentCategory: fixedCategory ?? null,
    phase: fixedCategory ? 'waiting_cards' : 'waiting_attack',
  };

  return { state: nextState, events };
}

/**
 * Aplica a ação automática quando o tempo da ronda esgota (proposta docs/02 secção 2.10):
 * - Escolhe a primeira categoria disponível (se atacante na fase waiting_attack).
 * - Escolhe a primeira carta por usar da mão (se na fase waiting_cards ou extra_round).
 */
export function handleTimeout(state: MatchState, playerId: string): EngineOutput {
  if (state.phase === 'waiting_attack') {
    const category = state.config.availableCategories[0];
    if (!category) {
      throw new EngineError('NO_AVAILABLE_CATEGORY', 'Não existem categorias disponíveis.');
    }
    const result = applyAttack(state, playerId, category);
    return {
      state: result.state,
      events: [
        { type: 'TIMEOUT_APPLIED', roundNumber: state.roundNumber, playerId, action: 'attack' },
        ...result.events,
      ],
    };
  }

  if (state.phase === 'waiting_cards' || state.phase === 'extra_round') {
    const player = findPlayer(state.players, playerId);
    const firstCard = getUnusedCards(player)[0];
    if (!firstCard) {
      throw new EngineError('NO_AVAILABLE_CARD', `O jogador "${playerId}" não tem cartas disponíveis.`);
    }
    const result = playCard(state, playerId, firstCard.id);
    return {
      state: result.state,
      events: [
        { type: 'TIMEOUT_APPLIED', roundNumber: state.roundNumber, playerId, action: 'play_card' },
        ...result.events,
      ],
    };
  }

  throw new EngineError('INVALID_PHASE', `Timeout não aplicável na fase "${state.phase}".`);
}

/**
 * Despachante puro de ações do motor.
 */
export function applyAction(state: MatchState, action: MatchAction): EngineOutput {
  switch (action.type) {
    case 'APPLY_ATTACK':
      return applyAttack(state, action.playerId, action.category);
    case 'PLAY_CARD':
      return playCard(state, action.playerId, action.cardId);
    case 'RESOLVE_ROUND':
      return resolveRound(state);
    case 'TIMEOUT':
      return handleTimeout(state, action.playerId);
    case 'FINISH_MATCH':
      return finishMatch(state);
  }
}
