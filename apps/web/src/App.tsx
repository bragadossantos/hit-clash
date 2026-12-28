import type { Card } from '@hit-clash/shared-types';
import { Badge } from './components/Badge';
import { Button } from './components/Button';
import { EntityCard } from './components/EntityCard';

/**
 * Cartas apenas de demonstração visual dos componentes base da Fase 0.
 * Não representam dados reais de catálogo (esses virão da ingestão na Fase 1).
 */
const SHOWCASE_CARDS: Card[] = [
  {
    id: 'demo-artist',
    name: 'Carta de Exemplo (Artista)',
    type: 'artist',
    subtitle: 'Pré-visualização de moldura',
    stats: { streaming: 88, charts: 76, awards: 64 },
  },
  {
    id: 'demo-album',
    name: 'Carta de Exemplo (Álbum)',
    type: 'album',
    subtitle: 'Pré-visualização de moldura',
    stats: { streaming: 74, video: 69, awards: 82 },
  },
  {
    id: 'demo-track',
    name: 'Carta de Exemplo (Música)',
    type: 'track',
    subtitle: 'Pré-visualização de moldura',
    stats: { streaming: 91, video: 85, dj_radio: 71 },
  },
];

export function App() {
  return (
    <main className="app-shell">
      <header className="hero">
        <span className="hero-eyebrow">Fase 0 — Fundação</span>
        <h1 className="hero-title">Hit Clash</h1>
        <p className="hero-subtitle">
          Monorepo, design tokens e componentes base prontos para a construção do jogo de cartas
          sobre música.
        </p>

        <div className="actions-row" aria-label="Exemplos de botões e estados">
          <Button variant="primary">Criar sala</Button>
          <Button variant="secondary">Entrar com código</Button>
          <Badge tone="win" label="Vitória" />
          <Badge tone="loss" label="Derrota" />
          <Badge tone="gold" label="Nível Ouro" />
        </div>
      </header>

      <section className="section" aria-labelledby="showcase-heading">
        <h2 id="showcase-heading" className="section-title">
          Componentes base de carta
        </h2>
        <p className="section-note">
          Valores abaixo são apenas placeholders visuais para validar molduras, contraste e
          espaçamento antes da Fase 1.
        </p>
        <div className="cards-grid">
          {SHOWCASE_CARDS.map((card) => (
            <EntityCard key={card.id} card={card} />
          ))}
        </div>
      </section>
    </main>
  );
}
