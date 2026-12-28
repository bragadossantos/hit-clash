export type BadgeTone = 'win' | 'loss' | 'gold';

const BADGE_ICONS: Record<BadgeTone, string> = {
  win: '▲',
  loss: '▼',
  gold: '★',
};

export interface BadgeProps {
  tone: BadgeTone;
  label: string;
}

export function Badge({ tone, label }: BadgeProps) {
  return (
    <span className={`hc-badge hc-badge--${tone}`}>
      <span aria-hidden="true">{BADGE_ICONS[tone]}</span>
      <span>{label}</span>
    </span>
  );
}
