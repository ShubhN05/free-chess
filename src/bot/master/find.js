// The legal move written like 'e2e4' (or 'e7e8q'), or null.
import { legalMoves, squareIndex, squareName } from '../../engine/index.js';

export const findMove = (position, uci) => legalMoves(position, squareIndex(uci.slice(0, 2)))
  .find(move => squareName(move.from) + squareName(move.to)
    + (move.promotion?.toLowerCase() ?? '') === uci) ?? null;
