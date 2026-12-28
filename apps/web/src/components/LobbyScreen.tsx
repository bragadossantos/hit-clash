import { useState, type FormEvent } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';

export interface LobbyScreenProps {
  roomCode: string;
  defaultPlayer1Name: string;
  defaultPlayer2Name: string;
  onStartSetup: (player1Name: string, player2Name: string) => void;
}

export function LobbyScreen({
  roomCode,
  defaultPlayer1Name,
  defaultPlayer2Name,
  onStartSetup,
}: LobbyScreenProps) {
  const [p1Name, setP1Name] = useState(defaultPlayer1Name);
  const [p2Name, setP2Name] = useState(defaultPlayer2Name);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onStartSetup(p1Name.trim() || 'Jogador 1', p2Name.trim() || 'Jogador 2');
  }

  return (
    <section className="panel" aria-labelledby="lobby-title">
      <div className="panel-header">
        <div>
          <span className="hero-eyebrow">Fase 2 — Jogo local (sem rede)</span>
          <h2 id="lobby-title" className="section-title">
            Sala X1
          </h2>
          <p className="section-note">
            Partida local para validar regras e interface usando diretamente o motor{' '}
            <code>@hit-clash/engine</code>.
          </p>
        </div>
        <Badge tone="gold" label={`Sala ${roomCode}`} />
      </div>

      <form className="lobby-form" onSubmit={handleSubmit}>
        <div className="field-grid">
          <label className="field">
            <span className="field-label">Nome do Jogador 1</span>
            <input
              type="text"
              className="hc-input"
              value={p1Name}
              onChange={(e) => setP1Name(e.target.value)}
              maxLength={32}
              placeholder="Jogador 1"
            />
          </label>

          <label className="field">
            <span className="field-label">Nome do Jogador 2</span>
            <input
              type="text"
              className="hc-input"
              value={p2Name}
              onChange={(e) => setP2Name(e.target.value)}
              maxLength={32}
              placeholder="Jogador 2"
            />
          </label>
        </div>

        <div className="info-box">
          <strong>Regras ativas neste teste:</strong> modo X1 (2 jogadores), 7 cartas por mão, 7
          rondas, escolha livre da mão, 1 ponto por vitória de ronda, desempate por atributo
          secundário / ronda extra / vitórias anteriores.
        </div>

        <div className="actions-row">
          <Button type="submit" variant="primary">
            Escolher mãos (7 cartas)
          </Button>
        </div>
      </form>
    </section>
  );
}
