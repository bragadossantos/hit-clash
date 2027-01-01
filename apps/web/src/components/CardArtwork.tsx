import { useState } from 'react';
import { CARD_TYPE_LABELS_PT, type Card } from '@hit-clash/shared-types';

const PALETTES: [string, string, string][] = [
  ['#0f3d2e', '#1ed760', '#0a1f18'],
  ['#3b2a09', '#f5c542', '#1a1204'],
  ['#1a2252', '#7c8cff', '#0b0e24'],
  ['#421126', '#ff3b5c', '#1c0710'],
  ['#133447', '#38bdf8', '#091821'],
  ['#34184a', '#c084fc', '#14091e'],
  ['#3d2112', '#fb923c', '#1a0e08'],
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HC';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export interface CardArtworkProps {
  card: Card;
}

/**
 * Capa visual da carta com proporção fixa (zero CLS — fix-layout-shift).
 * Usa imageUrl real (Spotify/YouTube) quando existir e cai com segurança
 * numa capa ilustrada de estúdio/vinil por tipo (artista, álbum, música).
 */
export function CardArtwork({ card }: CardArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const seed = hashString(`${card.id}:${card.name}`);
  const [c1, c2, c3] = PALETTES[seed % PALETTES.length]!;
  const initials = getInitials(card.name);

  if (card.imageUrl && !imgFailed) {
    return (
      <div className="hc-art-frame">
        <img
          src={card.imageUrl}
          alt={card.name}
          loading="lazy"
          decoding="async"
          className={`hc-art-img ${imgLoaded ? 'hc-art-img--loaded' : ''}`.trim()}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
        />
        <span className="hc-art-kind">{CARD_TYPE_LABELS_PT[card.type]}</span>
      </div>
    );
  }

  return (
    <div
      className={`hc-art-frame hc-art-frame--${card.type}`}
      style={{
        background: `radial-gradient(circle at 24% 20%, ${c2}55 0%, ${c1} 48%, ${c3} 100%)`,
      }}
    >
      {card.type === 'artist' ? (
        <svg className="hc-art-motif" viewBox="0 0 240 160" aria-hidden="true">
          <circle cx="120" cy="78" r="56" fill="none" stroke={c2} strokeOpacity="0.28" strokeWidth="1.5" />
          <circle cx="120" cy="78" r="40" fill="none" stroke={c2} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="120" cy="78" r="24" fill={c2} fillOpacity="0.18" />
        </svg>
      ) : null}

      {card.type === 'album' ? (
        <svg className="hc-art-motif" viewBox="0 0 240 160" aria-hidden="true">
          <g transform="translate(154, 80)">
            <circle r="54" fill="#0d0d12" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
            <circle r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <circle r="30" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <circle r="18" fill={c2} fillOpacity="0.85" />
            <circle r="5" fill="#0b0b0f" />
          </g>
          <rect x="28" y="26" width="108" height="108" rx="10" fill={c1} stroke="rgba(255,255,255,0.2)" />
        </svg>
      ) : null}

      {card.type === 'track' ? (
        <svg className="hc-art-motif" viewBox="0 0 240 160" aria-hidden="true">
          {Array.from({ length: 16 }, (_, idx) => {
            const h = 20 + ((seed + idx * 17) % 64);
            const x = 32 + idx * 11.5;
            return (
              <rect
                key={idx}
                x={x}
                y={80 - h / 2}
                width="6"
                height={h}
                rx="3"
                fill={idx % 3 === 0 ? c2 : 'rgba(255,255,255,0.45)'}
                fillOpacity={0.35 + ((idx % 4) * 0.16)}
              />
            );
          })}
        </svg>
      ) : null}

      <div className="hc-art-overlay">
        <span className="hc-art-kind">{CARD_TYPE_LABELS_PT[card.type]}</span>
        <span className="hc-art-initials" aria-hidden="true">
          {initials}
        </span>
      </div>
    </div>
  );
}
