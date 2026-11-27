// Lesson moves are written 'e2e4', with a small letter for promotion: 'e7e8q'.
import { squareIndex, squareName, legalMoves } from '../engine/index.js';

export const uciOf = move =>
  squareName(move.from) + squareName(move.to) + (move.promotion?.toLowerCase() ?? '');

// The legal move written `uci` in this position, or null.
export function findMove(position, uci) {
  if (typeof uci !== 'string' || !/^([a-h][1-8]){2}[qrbn]?$/.test(uci)) return null;
  const from = squareIndex(uci.slice(0, 2));
  return legalMoves(position, from).find(move => uciOf(move) === uci) ?? null;
}
