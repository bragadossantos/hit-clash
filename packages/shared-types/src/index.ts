export type GameMode = 'x1' | 'open_field';

export type CardType = 'artist' | 'album' | 'track';

export type CategoryId =
  | 'charts'
  | 'streaming'
  | 'video'
  | 'awards'
  | 'records'
  | 'brand'
  | 'dj_radio';

export const CATEGORY_LABELS_PT: Record<CategoryId, string> = {
  charts: 'Paradas',
  streaming: 'Streaming',
  video: 'Vídeo',
  awards: 'Prémios',
  records: 'Recordes',
  brand: 'Marca',
  dj_radio: 'DJ e rádio',
};

export const CARD_TYPE_LABELS_PT: Record<CardType, string> = {
  artist: 'Artista',
  album: 'Álbum',
  track: 'Música',
};

/**
 * Mapeamento de atributo secundário por categoria para desempate.
 * Proposta (docs/02-regras-do-jogo.md secção 2.6 e docs/10-questoes-em-aberto.md #3).
 */
export const SECONDARY_TIE_BREAK_CATEGORY: Partial<Record<CategoryId, CategoryId>> = {
  charts: 'streaming',
  streaming: 'video',
  video: 'streaming',
  awards: 'charts',
  records: 'awards',
  brand: 'streaming',
  dj_radio: 'streaming',
};

export interface Card {
  id: string;
  name: string;
  type: CardType;
  subtitle?: string;
  imageUrl?: string;
  /**
   * Valores normalizados (0–100) por categoria dentro do snapshot.
   * Cartas sem dado numa categoria devem ter 0 ou omitir a chave.
   */
  stats: Partial<Record<CategoryId, number>>;
}

export interface Player {
  id: string;
  displayName: string;
  hand: Card[];
  usedCardIds: string[];
  score: number;
  roundWins: number;
  eliminated: boolean;
  eliminatedAtRound: number | null;
}

export type MatchPhase =
  | 'waiting_attack'
  | 'waiting_cards'
  | 'round_resolved'
  | 'extra_round'
  | 'finished';

export interface MatchConfig {
  /** Número padrão de cartas por mão (facto: 7). */
  handSize: number;
  /** Máximo de jogadores no campo aberto (facto: 5). */
  maxOpenFieldPlayers: number;
  /** Mínimo de jogadores no campo aberto (facto: 3). */
  minOpenFieldPlayers: number;
  /** Limite máximo de rondas (proposta: 7, uma por carta). */
  maxRounds: number;
  /** Pontos ganhos ao vencer uma ronda (proposta: 1). */
  pointsPerRoundWin: number;
  /** Tempo limite por ronda em segundos (proposta: 30). */
  roundTimeoutSeconds: number;
  /** Categorias permitidas nesta partida. */
  availableCategories: CategoryId[];
  /**
   * Em modo desafio por tema, fixa a categoria para todas as rondas.
   * Se ausente, o atacante escolhe livremente.
   */
  fixedCategory?: CategoryId;
  /**
   * Eliminação no campo aberto: sai da partida (proposta atual, docs/10 #1).
   */
  eliminateForRestOfMatch: boolean;
}

export const DEFAULT_AVAILABLE_CATEGORIES: CategoryId[] = [
  'charts',
  'streaming',
  'video',
  'awards',
  'records',
  'brand',
  'dj_radio',
];

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  handSize: 7,
  maxOpenFieldPlayers: 5,
  minOpenFieldPlayers: 3,
  maxRounds: 7,
  pointsPerRoundWin: 1,
  roundTimeoutSeconds: 30,
  availableCategories: DEFAULT_AVAILABLE_CATEGORIES,
  eliminateForRestOfMatch: true,
};

export interface RoundPlay {
  playerId: string;
  cardId: string;
  value: number;
}

export type TieBreakMethod =
  | 'none'
  | 'secondary_category'
  | 'extra_round'
  | 'previous_round_wins'
  | 'unresolved';

export interface TieBreakResult {
  winners: string[];
  method: TieBreakMethod;
  secondaryCategory?: CategoryId;
}

export interface RoundResult {
  roundNumber: number;
  attackerId: string;
  category: CategoryId;
  plays: RoundPlay[];
  winnerId: string | null;
  tieBreak: TieBreakResult;
  eliminatedPlayerId: string | null;
  isExtraRound: boolean;
}

export interface MatchState {
  id: string;
  mode: GameMode;
  snapshotVersion: string;
  config: MatchConfig;
  players: Player[];
  roundNumber: number;
  attackerOrder: string[];
  attackerIndex: number;
  currentCategory: CategoryId | null;
  currentPlays: Record<string, string>;
  phase: MatchPhase;
  history: RoundResult[];
  winnerIds: string[];
  pendingTiePlayerIds: string[];
}

export type EngineErrorCode =
  | 'INVALID_PLAYER_COUNT'
  | 'INVALID_HAND_SIZE'
  | 'DUPLICATE_CARD_IN_HAND'
  | 'MATCH_ALREADY_FINISHED'
  | 'INVALID_PHASE'
  | 'NOT_ATTACKER'
  | 'INVALID_CATEGORY'
  | 'PLAYER_NOT_FOUND'
  | 'PLAYER_ELIMINATED'
  | 'CARD_NOT_IN_HAND'
  | 'CARD_ALREADY_USED'
  | 'ALREADY_PLAYED_THIS_ROUND'
  | 'ROUND_NOT_READY'
  | 'NO_AVAILABLE_CARD'
  | 'NO_AVAILABLE_CATEGORY';

export class EngineError extends Error {
  readonly code: EngineErrorCode;

  constructor(code: EngineErrorCode, message: string) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
  }
}

export type MatchEvent =
  | { type: 'MATCH_STARTED'; matchId: string; mode: GameMode; snapshotVersion: string; firstAttackerId: string }
  | { type: 'ATTACK_CHOSEN'; roundNumber: number; attackerId: string; category: CategoryId }
  | { type: 'CARD_PLAYED'; roundNumber: number; playerId: string; cardId: string }
  | { type: 'ROUND_RESOLVED'; result: RoundResult }
  | { type: 'PLAYER_ELIMINATED'; roundNumber: number; playerId: string }
  | { type: 'EXTRA_ROUND_REQUIRED'; roundNumber: number; tiedPlayerIds: string[]; category: CategoryId }
  | { type: 'TIMEOUT_APPLIED'; roundNumber: number; playerId: string; action: 'attack' | 'play_card' }
  | { type: 'MATCH_FINISHED'; winnerIds: string[]; tieBreakMethod: TieBreakMethod };

export interface EngineOutput {
  state: MatchState;
  events: MatchEvent[];
}

export type MatchAction =
  | { type: 'APPLY_ATTACK'; playerId: string; category: CategoryId }
  | { type: 'PLAY_CARD'; playerId: string; cardId: string }
  | { type: 'RESOLVE_ROUND' }
  | { type: 'TIMEOUT'; playerId: string }
  | { type: 'FINISH_MATCH' };
