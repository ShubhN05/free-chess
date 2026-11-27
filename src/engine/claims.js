// Draws a player may claim: three-times repetition and the fifty-move rule.
import { legalMoves, applyMove, inCheck } from './moves.js';
import { positionKey } from './repetition.js';

// The claim a position allows, given how often it has now appeared.
export function claimReason(appearances, halfmove) {
  if (appearances >= 3) return 'threefold';
  if (halfmove >= 100) return 'fifty';
  return null;
}

// The claim that would be correct after playing this move, or null.
export function claimAfter(position, move, keys) {
  const next = applyMove(position, move);
  if (inCheck(next) && legalMoves(next).length === 0) return null; // checkmate wins
  const key = positionKey(next);
  const appearances = keys.filter(k => k === key).length + 1;
  return claimReason(appearances, next.halfmove);
}
