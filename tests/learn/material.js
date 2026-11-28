// A small, plain search used to check tactics tasks: how much material a move
// wins when both sides then play their best captures. Test code only.
import {
  parseFen, applyMove, legalMoves, inCheck, squareName,
} from '../../src/engine/index.js';

const VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const MATE = 1000;

export const uci = move => squareName(move.from) + squareName(move.to)
  + (move.promotion?.toLowerCase() ?? '');

// Material from the point of view of the side to move.
export function balance(position) {
  let white = 0;
  for (const piece of position.board) {
    if (!piece) continue;
    const value = VALUE[piece.toUpperCase()];
    white += piece === piece.toUpperCase() ? value : -value;
  }
  return position.turn === 'w' ? white : -white;
}

const weight = move => (move.captured ? 10 * VALUE[move.captured.toUpperCase()] : 0)
  + (move.promotion ? 50 : 0);
const ordered = moves => moves.sort((a, b) => weight(b) - weight(a));

// Captures and promotions only, until the position is quiet.
function quiet(position, alpha, beta, ply, left) {
  const checked = inCheck(position);
  const moves = legalMoves(position);
  if (!moves.length) return checked ? ply - MATE : 0;
  let best = checked && left > 0 ? -MATE : balance(position);
  if (best >= beta) return best;
  alpha = Math.max(alpha, best);
  const wanted = checked && left > 0 ? moves : moves.filter(m => m.captured || m.promotion);
  for (const move of ordered(wanted)) {
    const score = -quiet(applyMove(position, move), -beta, -alpha, ply + 1, left - 1);
    best = Math.max(best, score);
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return best;
}

function search(position, depth, alpha, beta, ply) {
  if (depth <= 0) return quiet(position, alpha, beta, ply, 4);
  const moves = legalMoves(position);
  if (!moves.length) return inCheck(position) ? ply - MATE : 0;
  let best = -Infinity;
  for (const move of ordered(moves)) {
    const score = -search(applyMove(position, move), depth - 1, -beta, -alpha, ply + 1);
    best = Math.max(best, score);
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return best;
}

// What each legal move wins (or loses) compared with the position now, best
// first. `depth` counts half-moves, the first one included. Mate is MATE.
export function gains(position, depth = 4) {
  const start = balance(position);
  return legalMoves(position).map(move => {
    const score = -search(applyMove(position, move), depth - 1, -Infinity, Infinity, 1);
    return { move: uci(move), gain: score > MATE / 2 ? MATE : score - start };
  }).sort((a, b) => b.gain - a.gain);
}

export const gainsOf = (fen, depth) => gains(parseFen(fen), depth);
