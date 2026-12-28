import { describe, expect, it } from 'vitest';
import {
  EngineError,
  type Card,
  type CategoryId,
  type MatchState,
} from '@hit-clash/shared-types';
import {
  applyAttack,
  breakTie,
  eliminate,
  finishMatch,
  getCurrentAttackerId,
  handleTimeout,
  playCard,
  resolveRound,
  startMatch,
} from '../index.js';

function makeHand(prefix: string, overrides: Partial<Record<CategoryId, number>>[] = []): Card[] {
  return Array.from({ length: 7 }, (_, i) => ({
    id: `${prefix}-card-${i + 1}`,
    name: `${prefix} Card ${i + 1}`,
    type: i % 3 === 0 ? 'artist' : i % 3 === 1 ? 'album' : 'track',
    stats: {
      charts: 50 + i * 2,
      streaming: 60 + i * 2,
      video: 40 + i * 2,
      awards: 30 + i * 2,
      records: 20 + i * 2,
      brand: 10 + i * 2,
      dj_radio: 35 + i * 2,
      ...(overrides[i] ?? {}),
    },
  }));
}

function playFullRound(state: MatchState, category: CategoryId): MatchState {
  let current = state;
  if (current.phase === 'waiting_attack') {
    current = applyAttack(current, getCurrentAttackerId(current), category).state;
  }
  for (const player of current.players) {
    if (!player.eliminated) {
      const nextCard = player.hand.find((c) => !player.usedCardIds.includes(c.id))!;
      current = playCard(current, player.id, nextCard.id).state;
    }
  }
  return resolveRound(current).state;
}

describe('startMatch', () => {
  it('starts a valid X1 match with 2 players and 7 cards each', () => {
    const { state, events } = startMatch({
      id: 'match-1',
      mode: 'x1',
      snapshotVersion: '2026-01-01',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
      firstAttackerId: 'p2',
    });

    expect(state.phase).toBe('waiting_attack');
    expect(state.roundNumber).toBe(1);
    expect(getCurrentAttackerId(state)).toBe('p2');
    expect(events[0]).toMatchObject({ type: 'MATCH_STARTED', firstAttackerId: 'p2' });
  });

  it('rejects X1 with player count different from 2', () => {
    expect(() =>
      startMatch({
        id: 'match-bad',
        mode: 'x1',
        snapshotVersion: 'v1',
        players: [{ id: 'p1', displayName: 'Ana', hand: makeHand('p1') }],
      }),
    ).toThrowError(EngineError);
  });

  it('rejects open_field with more than 5 players', () => {
    const players = Array.from({ length: 6 }, (_, i) => ({
      id: `p${i + 1}`,
      displayName: `P${i + 1}`,
      hand: makeHand(`p${i + 1}`),
    }));

    expect(() =>
      startMatch({
        id: 'match-6',
        mode: 'open_field',
        snapshotVersion: 'v1',
        players,
      }),
    ).toThrowError(EngineError);
  });

  it('rejects hand with size different from 7 or duplicate cards', () => {
    const shortHand = makeHand('p1').slice(0, 6);
    expect(() =>
      startMatch({
        id: 'match-short',
        mode: 'x1',
        snapshotVersion: 'v1',
        players: [
          { id: 'p1', displayName: 'Ana', hand: shortHand },
          { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
        ],
      }),
    ).toThrowError(EngineError);

    const dupHand = makeHand('p1');
    dupHand[6] = { ...dupHand[0]! };
    expect(() =>
      startMatch({
        id: 'match-dup',
        mode: 'x1',
        snapshotVersion: 'v1',
        players: [
          { id: 'p1', displayName: 'Ana', hand: dupHand },
          { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
        ],
      }),
    ).toThrowError(EngineError);
  });
});

describe('applyAttack and playCard validation', () => {
  it('only allows the current attacker to choose the category', () => {
    const { state } = startMatch({
      id: 'm1',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
    });

    expect(() => applyAttack(state, 'p2', 'streaming')).toThrowError(/atacante/i);

    const attacked = applyAttack(state, 'p1', 'streaming').state;
    expect(attacked.phase).toBe('waiting_cards');
    expect(attacked.currentCategory).toBe('streaming');
  });

  it('prevents reusing a card played in a previous round', () => {
    const { state } = startMatch({
      id: 'm1',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1', [{ streaming: 90 }]) },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2', [{ streaming: 40 }]) },
      ],
    });

    const afterRound1 = playFullRound(state, 'streaming');
    const attackedRound2 = applyAttack(afterRound1, getCurrentAttackerId(afterRound1), 'charts').state;

    expect(() => playCard(attackedRound2, 'p1', 'p1-card-1')).toThrowError(/já foi usada/i);
  });

  it('does not mutate input state', () => {
    const { state } = startMatch({
      id: 'm1',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
    });
    const snapshotBefore = JSON.stringify(state);

    const attacked = applyAttack(state, 'p1', 'video').state;
    playCard(attacked, 'p1', 'p1-card-1');

    expect(JSON.stringify(state)).toBe(snapshotBefore);
  });
});

describe('resolveRound, tie-breaking and finishMatch', () => {
  it('completes a 7-round X1 match and declares the highest scorer as winner', () => {
    const p1Overrides = Array.from({ length: 7 }, (_, i) => ({ streaming: i < 5 ? 90 : 20 }));
    const p2Overrides = Array.from({ length: 7 }, (_, i) => ({ streaming: i < 5 ? 30 : 95 }));

    let state = startMatch({
      id: 'x1-full',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1', p1Overrides) },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2', p2Overrides) },
      ],
    }).state;

    for (let i = 0; i < 7; i += 1) {
      state = playFullRound(state, 'streaming');
    }

    expect(state.phase).toBe('finished');
    expect(state.history).toHaveLength(7);
    expect(state.winnerIds).toEqual(['p1']);
    expect(state.players.find((p) => p.id === 'p1')?.score).toBe(5);
    expect(state.players.find((p) => p.id === 'p2')?.score).toBe(2);
  });

  it('breaks ties using secondary category first (charts -> streaming)', () => {
    const state = startMatch({
      id: 'tie-sec',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1', [{ charts: 80, streaming: 92 }]) },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2', [{ charts: 80, streaming: 55 }]) },
      ],
    }).state;

    const after = playFullRound(state, 'charts');
    expect(after.history[0]?.winnerId).toBe('p1');
    expect(after.history[0]?.tieBreak.method).toBe('secondary_category');
    expect(after.history[0]?.tieBreak.secondaryCategory).toBe('streaming');
  });

  it('triggers extra_round when primary and secondary attributes tie and players have cards left', () => {
    let state = startMatch({
      id: 'tie-extra',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        {
          id: 'p1',
          displayName: 'Ana',
          hand: makeHand('p1', [
            { charts: 80, streaming: 70 },
            { charts: 95, streaming: 88 },
          ]),
        },
        {
          id: 'p2',
          displayName: 'Bruno',
          hand: makeHand('p2', [
            { charts: 80, streaming: 70 },
            { charts: 40, streaming: 50 },
          ]),
        },
      ],
    }).state;

    state = applyAttack(state, 'p1', 'charts').state;
    state = playCard(state, 'p1', 'p1-card-1').state;
    state = playCard(state, 'p2', 'p2-card-1').state;

    const extra = resolveRound(state);
    expect(extra.state.phase).toBe('extra_round');
    expect(extra.state.pendingTiePlayerIds).toEqual(['p1', 'p2']);
    expect(extra.events.some((e) => e.type === 'EXTRA_ROUND_REQUIRED')).toBe(true);

    let afterExtra = playCard(extra.state, 'p1', 'p1-card-2').state;
    afterExtra = playCard(afterExtra, 'p2', 'p2-card-2').state;
    const resolved = resolveRound(afterExtra).state;

    expect(resolved.history[0]?.isExtraRound).toBe(true);
    expect(resolved.history[0]?.winnerId).toBe('p1');
  });

  it('falls back to previous_round_wins in breakTie when no extra round is allowed', () => {
    const { state } = startMatch({
      id: 'tie-wins',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
    });
    const players = state.players.map((p) => (p.id === 'p2' ? { ...p, roundWins: 3 } : { ...p, roundWins: 1 }));
    const result = breakTie(players, ['p1', 'p2'], 'streaming', { allowExtraRound: false });
    expect(result).toEqual({ winners: ['p2'], method: 'previous_round_wins' });
  });

  it('allows explicit finishMatch and is idempotent when already finished', () => {
    let state = startMatch({
      id: 'm-fin',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1', [{ streaming: 99 }]) },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2', [{ streaming: 10 }]) },
      ],
    }).state;

    state = playFullRound(state, 'streaming');
    const finished = finishMatch(state);
    expect(finished.state.phase).toBe('finished');
    expect(finished.state.winnerIds).toEqual(['p1']);

    const again = finishMatch(finished.state);
    expect(again.events).toHaveLength(0);
  });
});

describe('open_field elimination', () => {
  it('eliminates the lowest-scoring player at the end of each round until 1 remains', () => {
    const state = startMatch({
      id: 'open-3',
      mode: 'open_field',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1', [{ video: 95 }, { video: 95 }]) },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2', [{ video: 60 }, { video: 30 }]) },
        { id: 'p3', displayName: 'Carla', hand: makeHand('p3', [{ video: 10 }, { video: 20 }]) },
      ],
    }).state;

    const afterR1 = playFullRound(state, 'video');
    expect(afterR1.players.filter((p) => p.eliminated)).toHaveLength(1);
    const eliminatedAfterR1 = afterR1.history[0]?.eliminatedPlayerId;
    expect(eliminatedAfterR1).toBe('p3');

    // Eliminated player cannot play in round 2
    const attackedR2 = applyAttack(afterR1, getCurrentAttackerId(afterR1), 'video').state;
    expect(() => playCard(attackedR2, 'p3', 'p3-card-2')).toThrowError(/eliminado/i);

    const afterR2 = playFullRound(afterR1, 'video');
    expect(afterR2.phase).toBe('finished');
    expect(afterR2.winnerIds).toEqual(['p1']);
  });

  it('breaks tie for elimination using lowest roundWins and then lowest played value', () => {
    const { state } = startMatch({
      id: 'elim-tie',
      mode: 'open_field',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
        { id: 'p3', displayName: 'Carla', hand: makeHand('p3') },
      ],
    });
    const result = eliminate(state.players, 1, 'streaming', [
      { playerId: 'p1', cardId: 'c1', value: 90 },
      { playerId: 'p2', cardId: 'c2', value: 40 },
      { playerId: 'p3', cardId: 'c3', value: 15 },
    ]);
    expect(result.eliminatedPlayerId).toBe('p3');
  });
});

describe('handleTimeout', () => {
  it('picks the first available category on attack timeout', () => {
    const { state } = startMatch({
      id: 'timeout-1',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
    });

    const out = handleTimeout(state, 'p1');
    expect(out.state.phase).toBe('waiting_cards');
    expect(out.state.currentCategory).toBe('charts');
    expect(out.events[0]).toMatchObject({ type: 'TIMEOUT_APPLIED', action: 'attack' });
  });

  it('picks the first unused card on card timeout', () => {
    let state = startMatch({
      id: 'timeout-2',
      mode: 'x1',
      snapshotVersion: 'v1',
      players: [
        { id: 'p1', displayName: 'Ana', hand: makeHand('p1') },
        { id: 'p2', displayName: 'Bruno', hand: makeHand('p2') },
      ],
    }).state;

    state = applyAttack(state, 'p1', 'streaming').state;
    const out = handleTimeout(state, 'p1');
    expect(out.state.currentPlays.p1).toBe('p1-card-1');
    expect(out.events[0]).toMatchObject({ type: 'TIMEOUT_APPLIED', action: 'play_card' });
  });
});
