import type { CSSProperties } from 'react';
import {
  CARD_TYPE_LABELS_PT,
  CATEGORY_LABELS_PT,
  type Card,
  type CategoryId,
} from '@hit-clash/shared-types';
import { CardArtwork } from './CardArtwork';

export interface EntityCardProps {
  card: Card;
  categories?: CategoryId[];
  selected?: boolean;
  disabled?: boolean;
  highlightCategory?: CategoryId | null;
  winner?: boolean;
  staggerIndex?: number;
  onSelect?: (card: Card) => void;
}

function getAveragePower(card: Card): number {
  const values = Object.values(card.stats).filter((v): v is number => typeof v === 'number');
  if (values.length === 0) return 0;
  return Math.round(values.reduce((acc, v) => acc + v, 0) / values.length);
}

export function EntityCard({
  card,
  categories,
  selected = false,
  disabled = false,
  highlightCategory = null,
  winner = false,
  staggerIndex,
  onSelect,
}: EntityCardProps) {
  const entries = (Object.entries(card.stats) as [CategoryId, number][]).filter(([cat]) =>
    categories ? categories.includes(cat) : true,
  );
  const power = getAveragePower(card);

  const classes = [
    'hc-card',
    `hc-card--${card.type}`,
    selected ? 'hc-card--selected' : '',
    winner ? 'hc-card--winner' : '',
    disabled ? 'hc-card--disabled' : '',
    onSelect && !disabled ? 'hc-card--interactive' : '',
    staggerIndex !== undefined ? 'hc-stagger-item' : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Atrasos não uniformes (choreograph): os primeiros entram mais rápido formando uma onda
  const delayMs =
    staggerIndex === undefined
      ? undefined
      : Math.min(staggerIndex, 5) * Math.max(24, 52 - staggerIndex * 5);

  const style: CSSProperties | undefined =
    delayMs !== undefined
      ? ({ '--stagger-delay': `${delayMs}ms` } as CSSProperties)
      : undefined;

  const content = (
    <>
      <div className="hc-card-art-wrap">
        <CardArtwork card={card} />
        <span className="hc-power-pill" title="Poder médio da carta">
          {power}
        </span>
        {selected ? (
          <span className="hc-card-check" aria-label="Selecionada">
            ✓
          </span>
        ) : null}
      </div>

      <header className="hc-card-header">
        <div className="hc-card-title-group">
          <h3 className="hc-card-name">{card.name}</h3>
          {card.subtitle ? <p className="hc-card-subtitle">{card.subtitle}</p> : null}
        </div>
      </header>

      <ul className="hc-stat-list">
        {entries.map(([category, value]) => {
          const isHighlighted = highlightCategory === category;
          const clamped = Math.max(0, Math.min(100, value));
          return (
            <li
              key={category}
              className={`hc-stat-item ${isHighlighted ? 'hc-stat-item--highlight' : ''}`.trim()}
            >
              <div className="hc-stat-row">
                <span className="hc-stat-label">{CATEGORY_LABELS_PT[category]}</span>
                <span className="hc-stat-value">{value}</span>
              </div>
              <div className="hc-stat-track" aria-hidden="true">
                <div
                  className={`hc-stat-fill ${isHighlighted ? 'hc-stat-fill--accent' : ''}`.trim()}
                  style={{ clipPath: `inset(0 ${100 - clamped}% 0 0 round 999px)` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        className={classes}
        style={style}
        disabled={disabled}
        aria-pressed={selected}
        aria-label={`${CARD_TYPE_LABELS_PT[card.type]}: ${card.name}`}
        onClick={() => onSelect(card)}
      >
        {content}
      </button>
    );
  }

  return (
    <article
      className={classes}
      style={style}
      aria-label={`${CARD_TYPE_LABELS_PT[card.type]}: ${card.name}`}
    >
      {content}
    </article>
  );
}
