export {
  startMatch,
  applyAttack,
  playCard,
  resolveRound,
  eliminate,
  breakTie,
  finishMatch,
  handleTimeout,
  applyAction,
  getCurrentAttackerId,
  getActivePlayers,
  getUnusedCards,
} from './engine.js';

export type { StartMatchPlayerInput, StartMatchParams, EliminationResult } from './engine.js';
