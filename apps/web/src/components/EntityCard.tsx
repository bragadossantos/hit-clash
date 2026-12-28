import {
  CARD_TYPE_LABELS_PT,
  CATEGORY_LABELS_PT,
  type Card,
  type CategoryId,
} from '@hit-clash/shared-types';

export interface EntityCardProps {
  card: Card;
  categories?: CategoryId[];
}

export function EntityCard({ card, categories }: EntityCardProps) {
  const entries = (Object.entries(card.stats) as [CategoryId, number][]).filter(([cat]) =>
    categories ? categories.includes(cat) : true,
  );

  return (
    <article className={`hc-card hc-card--${card.type}`} aria-label={`${CARD_TYPE_LABELS_PT[card.type]}: ${card.name}`}>
      <header>
        <div className="hc-card-type">{CARD_TYPE_LABELS_PT[card.type]}</div>
        <h3 className="hc-card-name">{card.name}</h3>
        {card.subtitle ? <p className="hc-card-subtitle">{card.subtitle}</p> : null}
      </header>

      <ul className="hc-stat-list">
        {entries.map(([category, value]) => (
          <li key={category} className="hc-stat-item">
            <span className="hc-stat-label">{CATEGORY_LABELS_PT[category]}</span>
            <span className="hc-stat-value">{value}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
