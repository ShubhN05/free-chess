// Moves so bad that even a beginner's opponent should not play them.
import { applyMove, legalMoves, inCheck } from '../engine/index.js';
import { evaluate } from './evaluate.js';

const AHEAD = 150; // hundredths of a pawn

// Leaving the queen to be taken (unless a queen was just won), or
// stalemating an opponent who was losing.
export function isAbsurd(position, move) {
  const after = applyMove(position, move);
  const replies = legalMoves(after);
  if (replies.length === 0) return !inCheck(after) && evaluate(position) > AHEAD;
  if (move.captured?.toUpperCase() === 'Q') return false;
  return replies.some(reply => reply.captured?.toUpperCase() === 'Q');
}

// `wanted` if it is acceptable, otherwise another move chosen by chance.
export function sensible(position, wanted, random) {
  if (!isAbsurd(position, wanted)) return wanted;
  const others = legalMoves(position).filter(move => !isAbsurd(position, move));
  return others.length ? others[Math.floor(random() * others.length)] : wanted;
}
