import {
  CARD_TYPE_LABELS_PT,
  CATEGORY_LABELS_PT,
  type Card,
  type CategoryId,
} from '@hit-clash/shared-types';

export interface EntityCardProps {
  card: Card;
  categories?: CategoryId[];
  selected?: boolean;
  disabled?: boolean;
  highlightCategory?: CategoryId | null;
  onSelect?: (card: Card) => void;
}

export function EntityCard({
  card,
  categories,
  selected = false,
  disabled = false,
  highlightCategory = null,
  onSelect,
}: EntityCardProps) {
  const entries = (Object.entries(card.stats) as [CategoryId, number][]).filter(([cat]) =>
    categories ? categories.includes(cat) : true,
  );

  const classes = [
    'hc-card',
    `hc-card--${card.type}`,
    selected ? 'hc-card--selected' : '',
    disabled ? 'hc-card--disabled' : '',
    onSelect && !disabled ? 'hc-card--interactive' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <header className="hc-card-header">
        <div>
          <div className="hc-card-type">{CARD_TYPE_LABELS_PT[card.type]}</div>
          <h3 className="hc-card-name">{card.name}</h3>
          {card.subtitle ? <p className="hc-card-subtitle">{card.subtitle}</p> : null}
        </div>
        {selected ? (
          <span className="hc-card-check" aria-label="Selecionada">
            ✓
          </span>
        ) : null}
      </header>

      <ul className="hc-stat-list">
        {entries.map(([category, value]) => {
          const isHighlighted = highlightCategory === category;
          return (
            <li
              key={category}
              className={`hc-stat-item ${isHighlighted ? 'hc-stat-item--highlight' : ''}`.trim()}
            >
              <span className="hc-stat-label">{CATEGORY_LABELS_PT[category]}</span>
              <span className="hc-stat-value">{value}</span>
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
      aria-label={`${CARD_TYPE_LABELS_PT[card.type]}: ${card.name}`}
    >
      {content}
    </article>
  );
}
