import { useState } from 'react';
import {
  applyAttack,
  getCurrentAttackerId,
  handleTimeout,
  playCard,
  resolveRound,
  startMatch,
} from '@hit-clash/engine';
import {
  EngineError,
  type Card,
  type CategoryId,
  type MatchState,
  type RoundResult,
} from '@hit-clash/shared-types';
import { Button } from './components/Button';
import { HandSelectionScreen } from './components/HandSelectionScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { MatchScreen } from './components/MatchScreen';
import { ResultScreen } from './components/ResultScreen';
import { DEMO_LOCAL_CARDS } from './data/demoCatalog';

type Screen = 'lobby' | 'hand_p1' | 'hand_p2' | 'match' | 'result';

function generateLocalRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function App() {
  const [screen, setScreen] = useState<Screen>('lobby');
  const [roomCode, setRoomCode] = useState<string>(() => generateLocalRoomCode());
  const [p1Name, setP1Name] = useState('Jogador 1');
  const [p2Name, setP2Name] = useState('Jogador 2');
  const [p1Hand, setP1Hand] = useState<Card[]>([]);
  const [p2Hand, setP2Hand] = useState<Card[]>([]);
  const [match, setMatch] = useState<MatchState | null>(null);
  const [lastRoundResult, setLastRoundResult] = useState<RoundResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function launchMatch(hand1: Card[], hand2: Card[]) {
    const output = startMatch({
      id: `local-${roomCode}`,
      mode: 'x1',
      snapshotVersion: 'demo-local-v1',
      players: [
        { id: 'p1', displayName: p1Name, hand: hand1 },
        { id: 'p2', displayName: p2Name, hand: hand2 },
      ],
    });
    setMatch(output.state);
    setLastRoundResult(null);
    setErrorMessage(null);
    setScreen('match');
  }

  function maybeResolveRound(nextState: MatchState) {
    const eligibleIds =
      nextState.phase === 'extra_round' && nextState.pendingTiePlayerIds.length > 0
        ? nextState.pendingTiePlayerIds
        : nextState.players.filter((p) => !p.eliminated).map((p) => p.id);

    const allPlayed = eligibleIds.every((id) => Boolean(nextState.currentPlays[id]));
    if (!allPlayed) {
      setMatch(nextState);
      return;
    }

    const resolved = resolveRound(nextState);
    setMatch(resolved.state);
    const roundEvent = resolved.events.find((e) => e.type === 'ROUND_RESOLVED');
    if (roundEvent && roundEvent.type === 'ROUND_RESOLVED') {
      setLastRoundResult(roundEvent.result);
    }
    const extraEvent = resolved.events.find((e) => e.type === 'EXTRA_ROUND_REQUIRED');
    if (extraEvent) {
      setErrorMessage('Empate no atributo principal e secundário! Joguem uma nova carta.');
    }
  }

  function runSafe(fn: () => void) {
    try {
      setErrorMessage(null);
      fn();
    } catch (err) {
      if (err instanceof EngineError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Ocorreu um erro inesperado no motor de regras.');
      }
    }
  }

  function handleStartSetup(name1: string, name2: string) {
    setP1Name(name1);
    setP2Name(name2);
    setScreen('hand_p1');
  }

  function handleConfirmP1Hand(cards: Card[]) {
    setP1Hand(cards);
    setScreen('hand_p2');
  }

  function handleConfirmP2Hand(cards: Card[]) {
    setP2Hand(cards);
    runSafe(() => launchMatch(p1Hand, cards));
  }

  function handleChooseCategory(category: CategoryId) {
    if (!match) return;
    runSafe(() => {
      const attackerId = getCurrentAttackerId(match);
      const out = applyAttack(match, attackerId, category);
      setMatch(out.state);
    });
  }

  function handlePlayCard(playerId: string, cardId: string) {
    if (!match) return;
    runSafe(() => {
      const out = playCard(match, playerId, cardId);
      maybeResolveRound(out.state);
    });
  }

  function handleTimeoutAction(playerId: string) {
    if (!match) return;
    runSafe(() => {
      const out = handleTimeout(match, playerId);
      if (out.state.phase === 'waiting_cards' && match.phase === 'waiting_attack') {
        setMatch(out.state);
      } else {
        maybeResolveRound(out.state);
      }
    });
  }

  function handleRematch() {
    runSafe(() => launchMatch(p1Hand, p2Hand));
  }

  function handleNewLobby() {
    setRoomCode(generateLocalRoomCode());
    setP1Hand([]);
    setP2Hand([]);
    setMatch(null);
    setLastRoundResult(null);
    setErrorMessage(null);
    setScreen('lobby');
  }

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ◆
          </span>
          <h1 className="brand-title">Hit Clash</h1>
        </div>
        {screen !== 'lobby' ? (
          <Button variant="secondary" onClick={handleNewLobby}>
            Nova sala
          </Button>
        ) : null}
      </header>

      {screen === 'lobby' ? (
        <LobbyScreen
          roomCode={roomCode}
          defaultPlayer1Name={p1Name}
          defaultPlayer2Name={p2Name}
          onStartSetup={handleStartSetup}
        />
      ) : null}

      {screen === 'hand_p1' ? (
        <HandSelectionScreen
          playerName={p1Name}
          playerStepLabel="Preparação 1/2"
          availableCards={DEMO_LOCAL_CARDS}
          onConfirm={handleConfirmP1Hand}
          onBack={() => setScreen('lobby')}
        />
      ) : null}

      {screen === 'hand_p2' ? (
        <HandSelectionScreen
          playerName={p2Name}
          playerStepLabel="Preparação 2/2"
          availableCards={DEMO_LOCAL_CARDS}
          onConfirm={handleConfirmP2Hand}
          onBack={() => setScreen('hand_p1')}
        />
      ) : null}

      {screen === 'match' && match ? (
        <MatchScreen
          match={match}
          lastRoundResult={lastRoundResult}
          errorMessage={errorMessage}
          onChooseCategory={handleChooseCategory}
          onPlayCard={handlePlayCard}
          onTimeout={handleTimeoutAction}
          onDismissRoundSummary={() => setLastRoundResult(null)}
          onViewResults={() => setScreen('result')}
        />
      ) : null}

      {screen === 'result' && match ? (
        <ResultScreen match={match} onRematch={handleRematch} onNewLobby={handleNewLobby} />
      ) : null}
    </main>
  );
}
