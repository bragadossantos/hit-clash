import {
  getCurrentAttackerId,
  getUnusedCards,
} from '@hit-clash/engine';
import {
  CATEGORY_LABELS_PT,
  type Card,
  type CategoryId,
  type MatchState,
  type RoundResult,
} from '@hit-clash/shared-types';
import { Badge } from './Badge';
import { Button } from './Button';
import { EntityCard } from './EntityCard';

const TIE_BREAK_LABELS_PT: Record<RoundResult['tieBreak']['method'], string> = {
  none: '',
  secondary_category: 'Desempate por atributo secundário',
  extra_round: 'Desempate por ronda extra',
  previous_round_wins: 'Desempate por vitórias anteriores',
  unresolved: 'Empate sem resolução',
};

export interface MatchScreenProps {
  match: MatchState;
  lastRoundResult: RoundResult | null;
  errorMessage: string | null;
  onChooseCategory: (category: CategoryId) => void;
  onPlayCard: (playerId: string, cardId: string) => void;
  onTimeout: (playerId: string) => void;
  onDismissRoundSummary: () => void;
  onViewResults: () => void;
}

export function MatchScreen({
  match,
  lastRoundResult,
  errorMessage,
  onChooseCategory,
  onPlayCard,
  onTimeout,
  onDismissRoundSummary,
  onViewResults,
}: MatchScreenProps) {
  const attackerId = getCurrentAttackerId(match);
  const attacker = match.players.find((p) => p.id === attackerId);
  const isExtraRound = match.phase === 'extra_round';

  const pendingPlayers = match.players.filter((player) => {
    if (player.eliminated) return false;
    if (isExtraRound && !match.pendingTiePlayerIds.includes(player.id)) return false;
    return !match.currentPlays[player.id];
  });
  const activeCardPlayer = pendingPlayers[0] ?? null;

  function findCardById(playerId: string, cardId: string): Card | undefined {
    const player = match.players.find((p) => p.id === playerId);
    return player?.hand.find((c) => c.id === cardId);
  }

  return (
    <section className="panel" aria-labelledby="match-title">
      <div className="scoreboard">
        <div>
          <span className="hero-eyebrow">
            {isExtraRound
              ? `Ronda extra (${match.roundNumber}/${match.config.maxRounds})`
              : `Ronda ${match.roundNumber}/${match.config.maxRounds}`}
          </span>
          <h2 id="match-title" className="section-title">
            {attacker ? `Atacante: ${attacker.displayName}` : 'Partida em curso'}
          </h2>
        </div>

        <div className="score-pills" aria-label="Pontuação atual">
          {match.players.map((player) => (
            <div key={player.id} className="score-pill">
              <span className="score-pill-name">{player.displayName}</span>
              <span className="score-pill-value">{player.score} pts</span>
              <span className="score-pill-cards">
                {getUnusedCards(player).length} cartas
              </span>
            </div>
          ))}
        </div>
      </div>

      {errorMessage ? (
        <div className="error-box" role="alert">
          {errorMessage}
        </div>
      ) : null}

      {lastRoundResult ? (
        <div className="round-summary" aria-live="polite">
          <div className="round-summary-header">
            <div>
              <h3 className="section-title">
                Resultado da ronda {lastRoundResult.roundNumber}
              </h3>
              <p className="section-note">
                Categoria: <strong>{CATEGORY_LABELS_PT[lastRoundResult.category]}</strong>
                {lastRoundResult.tieBreak.method !== 'none'
                  ? ` · ${TIE_BREAK_LABELS_PT[lastRoundResult.tieBreak.method]}`
                  : ''}
              </p>
            </div>
            {lastRoundResult.winnerId ? (
              <Badge
                tone="win"
                label={`Vencedor: ${
                  match.players.find((p) => p.id === lastRoundResult.winnerId)?.displayName ?? ''
                }`}
              />
            ) : (
              <Badge tone="gold" label="Empate" />
            )}
          </div>

          <div className="duel-stage">
            {lastRoundResult.plays.map((play, idx) => {
              const player = match.players.find((p) => p.id === play.playerId);
              const card = findCardById(play.playerId, play.cardId);
              const isWinner = lastRoundResult.winnerId === play.playerId;
              return (
                <div key={play.playerId} className="duel-slot">
                  {idx === 1 ? (
                    <div className="duel-vs" aria-hidden="true">
                      VS
                    </div>
                  ) : null}
                  <div className="played-card-wrap">
                    <div className="played-card-meta">
                      <strong>{player?.displayName}</strong>
                      <Badge
                        tone={isWinner ? 'win' : lastRoundResult.winnerId ? 'loss' : 'gold'}
                        label={
                          isWinner
                            ? 'Vitória (+1)'
                            : lastRoundResult.winnerId
                              ? 'Derrota'
                              : 'Empate'
                        }
                      />
                    </div>
                    {card ? (
                      <EntityCard
                        card={card}
                        winner={isWinner}
                        staggerIndex={idx}
                        highlightCategory={lastRoundResult.category}
                        categories={[lastRoundResult.category, 'streaming', 'charts', 'video']}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="panel-footer">
            {match.phase === 'finished' ? (
              <Button variant="primary" onClick={onViewResults}>
                Ver resultado final
              </Button>
            ) : (
              <Button variant="primary" onClick={onDismissRoundSummary}>
                Avançar para a ronda {match.roundNumber}
              </Button>
            )}
          </div>
        </div>
      ) : match.phase === 'waiting_attack' ? (
        <div className="phase-block">
          <div className="phase-header">
            <h3 className="phase-title">
              {attacker?.displayName}, escolhe a categoria de ataque
            </h3>
            <Button variant="secondary" onClick={() => onTimeout(attackerId)}>
              Simular tempo esgotado
            </Button>
          </div>
          <div className="category-grid">
            {match.config.availableCategories.map((category) => (
              <Button
                key={category}
                variant="secondary"
                className="category-btn"
                onClick={() => onChooseCategory(category)}
              >
                {CATEGORY_LABELS_PT[category]}
              </Button>
            ))}
          </div>
        </div>
      ) : activeCardPlayer ? (
        <div className="phase-block">
          <div className="phase-header">
            <div>
              <h3 className="phase-title">
                {activeCardPlayer.displayName}, escolhe uma carta da tua mão
              </h3>
              <p className="section-note">
                Categoria da ronda:{' '}
                <strong>
                  {match.currentCategory ? CATEGORY_LABELS_PT[match.currentCategory] : '—'}
                </strong>
                {isExtraRound ? ' · Empate! Joga uma nova carta.' : ''}
              </p>
            </div>
            <Button variant="secondary" onClick={() => onTimeout(activeCardPlayer.id)}>
              Simular tempo esgotado
            </Button>
          </div>

          <div className="cards-grid">
            {getUnusedCards(activeCardPlayer).map((card, index) => (
              <EntityCard
                key={card.id}
                card={card}
                staggerIndex={index}
                highlightCategory={match.currentCategory}
                onSelect={(chosen) => onPlayCard(activeCardPlayer.id, chosen.id)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
