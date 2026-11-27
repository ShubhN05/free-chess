// Count every legal move sequence of a given length. Used to prove the rules.
import { legalMoves, applyMove } from './moves.js';

export function perft(position, depth) {
  if (depth === 0) return 1;
  const moves = legalMoves(position);
  if (depth === 1) return moves.length;
  let total = 0;
  for (const move of moves) total += perft(applyMove(position, move), depth - 1);
  return total;
}
