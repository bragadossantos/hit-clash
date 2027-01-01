import {
  CATEGORY_LABELS_PT,
  type MatchState,
} from '@hit-clash/shared-types';
import { Badge } from './Badge';
import { Button } from './Button';

export interface ResultScreenProps {
  match: MatchState;
  onRematch: () => void;
  onNewLobby: () => void;
}

export function ResultScreen({ match, onRematch, onNewLobby }: ResultScreenProps) {
  const winners = match.players.filter((p) => match.winnerIds.includes(p.id));
  const winnerLabel =
    winners.length === 1
      ? winners[0]!.displayName
      : winners.map((w) => w.displayName).join(' e ');

  return (
    <section className="panel" aria-labelledby="result-title">
      <div className="panel-header">
        <div>
          <span className="hero-eyebrow">Partida terminada</span>
          <h2 id="result-title" className="section-title">
            {winners.length === 1 ? `Vitória de ${winnerLabel}` : `Empate: ${winnerLabel}`}
          </h2>
          <p className="section-note">
            Snapshot local: <code>{match.snapshotVersion}</code> · {match.history.length} rondas
            jogadas.
          </p>
        </div>
        <Badge tone="gold" label="X1 concluído" />
      </div>

      <div className="result-scores">
        {match.players.map((player) => {
          const isWinner = match.winnerIds.includes(player.id);
          return (
            <div
              key={player.id}
              className={`result-player-card ${isWinner ? 'result-player-card--winner' : ''}`.trim()}
            >
              <div>
                <h3 className="hc-card-name">{player.displayName}</h3>
                <p className="section-note">{player.roundWins} vitórias em rondas</p>
              </div>
              <div className="result-player-right">
                <span className="result-score">{player.score} pts</span>
                <Badge
                  tone={isWinner ? 'win' : 'loss'}
                  label={isWinner ? 'Vencedor' : 'Derrotado'}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="history-wrap">
        <h3 className="phase-title">Histórico de rondas</h3>
        <div className="table-scroll">
          <table className="hc-table">
            <thead>
              <tr>
                <th>Ronda</th>
                <th>Categoria</th>
                <th>Vencedor</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {match.history.map((round, index) => {
                const winner = match.players.find((p) => p.id === round.winnerId);
                return (
                  <tr key={`${round.roundNumber}-${index}`}>
                    <td>
                      #{round.roundNumber}
                      {round.isExtraRound ? ' (extra)' : ''}
                    </td>
                    <td>{CATEGORY_LABELS_PT[round.category]}</td>
                    <td>{winner?.displayName ?? 'Empate'}</td>
                    <td>
                      {round.tieBreak.method === 'secondary_category'
                        ? `Desempate: ${CATEGORY_LABELS_PT[round.tieBreak.secondaryCategory ?? round.category]}`
                        : round.tieBreak.method === 'previous_round_wins'
                          ? 'Desempate: vitórias anteriores'
                          : round.isExtraRound
                            ? 'Ronda extra'
                            : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel-footer">
        <Button variant="secondary" onClick={onNewLobby}>
          Nova sala
        </Button>
        <Button variant="primary" onClick={onRematch}>
          Jogar novamente
        </Button>
      </div>
    </section>
  );
}
