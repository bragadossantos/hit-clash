import { useState } from 'react';
import { DEFAULT_MATCH_CONFIG, type Card } from '@hit-clash/shared-types';
import { Badge } from './Badge';
import { Button } from './Button';
import { EntityCard } from './EntityCard';

export interface HandSelectionScreenProps {
  playerName: string;
  playerStepLabel: string;
  availableCards: Card[];
  onConfirm: (selectedCards: Card[]) => void;
  onBack: () => void;
}

const HAND_SIZE = DEFAULT_MATCH_CONFIG.handSize;

export function HandSelectionScreen({
  playerName,
  playerStepLabel,
  availableCards,
  onConfirm,
  onBack,
}: HandSelectionScreenProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  function toggleCard(card: Card) {
    setSelectedIds((prev) => {
      if (prev.includes(card.id)) {
        return prev.filter((id) => id !== card.id);
      }
      if (prev.length >= HAND_SIZE) {
        return prev;
      }
      return [...prev, card.id];
    });
  }

  function autoSelectFirstSeven() {
    setSelectedIds(availableCards.slice(0, HAND_SIZE).map((c) => c.id));
  }

  function handleConfirm() {
    const selectedCards = selectedIds
      .map((id) => availableCards.find((c) => c.id === id))
      .filter((c): c is Card => Boolean(c));
    if (selectedCards.length === HAND_SIZE) {
      onConfirm(selectedCards);
    }
  }

  const isReady = selectedIds.length === HAND_SIZE;

  return (
    <section className="panel" aria-labelledby="hand-title">
      <div className="panel-header">
        <div>
          <span className="hero-eyebrow">{playerStepLabel}</span>
          <h2 id="hand-title" className="section-title">
            {playerName}, escolhe a tua mão
          </h2>
          <p className="section-note">
            Seleciona exatamente {HAND_SIZE} cartas. Valores abaixo são apenas de demonstração
            para validação local.
          </p>
        </div>
        <Badge
          tone={isReady ? 'win' : 'gold'}
          label={`${selectedIds.length}/${HAND_SIZE} cartas`}
        />
      </div>

      <div className="actions-row">
        <Button variant="secondary" onClick={autoSelectFirstSeven}>
          Selecionar 7 automaticamente
        </Button>
        <Button variant="secondary" onClick={() => setSelectedIds([])}>
          Limpar seleção
        </Button>
      </div>

      <div className="cards-grid">
        {availableCards.map((card, index) => {
          const selected = selectedIds.includes(card.id);
          const disabled = !selected && selectedIds.length >= HAND_SIZE;
          return (
            <EntityCard
              key={card.id}
              card={card}
              selected={selected}
              disabled={disabled}
              staggerIndex={index}
              categories={['streaming', 'charts', 'video', 'awards']}
              onSelect={toggleCard}
            />
          );
        })}
      </div>

      <div className="panel-footer">
        <Button variant="secondary" onClick={onBack}>
          Voltar à sala
        </Button>
        <Button variant="primary" disabled={!isReady} onClick={handleConfirm}>
          Confirmar mão ({selectedIds.length}/{HAND_SIZE})
        </Button>
      </div>
    </section>
  );
}
