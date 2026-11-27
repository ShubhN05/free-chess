// Looking ahead: alpha-beta search over the engine's legal moves.
import {
  legalMoves, applyMove, inCheck, isDeadPosition, positionKey,
} from '../engine/index.js';
import { evaluate, VALUES } from './evaluate.js';

export const MATE = 100000;
const EXTRA_DEPTH = 10; // how far the look at captures may go
const TIME_UP = Symbol('time up');

// Captures first (big victim, small attacker), then queen promotions.
function interest(move) {
  if (move.captured) {
    return 10000 + 10 * VALUES[move.captured.toUpperCase()] - VALUES[move.piece.toUpperCase()] / 10;
  }
  return move.promotion === 'Q' ? 9000 : 0;
}
const ordered = moves => moves.sort((a, b) => interest(b) - interest(a));

// A move-count draw is worth almost nothing either way, but not exactly zero:
// the side with more on the board should keep it, in case the other side plays on.
const drawLean = node => Math.max(-9, Math.min(9, Math.trunc(evaluate(node) / 100))) || 0;

function shuffled(moves, random) {
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }
  return moves;
}

export function search(position, {
  depth, quiet = false, drawAware = false, timeMs = 1000,
  seen = new Set(), now = () => performance.now(), random = Math.random,
}) {
  const root = ordered(shuffled(legalMoves(position), random));
  if (root.length === 0) return null;
  const deadline = now() + timeMs;
  const line = new Set(); // positions on the way to the one being searched
  let mayStop = false;

  function checkTime() {
    if (mayStop && now() >= deadline) throw TIME_UP;
  }

  // Captures and promotions are followed until the position is calm.
  function calm(node, alpha, beta, ply, extra) {
    checkTime();
    const check = inCheck(node);
    const moves = legalMoves(node);
    if (moves.length === 0) return check ? -MATE + ply : 0;
    if (extra >= EXTRA_DEPTH) return evaluate(node);
    let best = alpha;
    if (!check) {
      const stand = evaluate(node);
      if (stand >= beta) return stand;
      best = Math.max(best, stand);
    }
    const next = check ? moves : moves.filter(m => m.captured || m.promotion === 'Q');
    for (const move of ordered(next)) {
      const score = -calm(applyMove(node, move), -beta, -best, ply + 1, extra + 1);
      if (score >= beta) return score;
      best = Math.max(best, score);
    }
    return best;
  }

  const isMate = node => inCheck(node) && legalMoves(node).length === 0;

  function look(node, left, alpha, beta, ply) {
    checkTime();
    let key = null;
    if (drawAware) {
      // A repeat needs at least four moves without a capture or pawn move.
      if (node.halfmove >= 4 || left >= 4) key = positionKey(node);
      if (node.halfmove >= 4 && (seen.has(key) || line.has(key))) return 0;
      // 75 moves: drawn at once, unless this move gave mate.
      if (node.halfmove >= 150) return isMate(node) ? -MATE + ply : drawLean(node);
    }
    // 50 moves: the side to move MAY claim a draw, or may play on and take
    // something. So for that side the position is worth at least that draw.
    const claimable = drawAware && node.halfmove >= 100;
    const claim = claimable ? drawLean(node) : -Infinity;
    if (claimable) {
      if (isMate(node)) return -MATE + ply;
      if (claim >= beta) return claim;
      alpha = Math.max(alpha, claim);
    }
    if (isDeadPosition(node)) return 0;
    if (left <= 0) {
      if (quiet) return calm(node, alpha, beta, ply, 0);
      if (isMate(node)) return -MATE + ply;
      return Math.max(claim, evaluate(node));
    }
    const moves = legalMoves(node);
    if (moves.length === 0) return inCheck(node) ? -MATE + ply : 0;
    const added = key !== null && !line.has(key);
    if (added) line.add(key);
    let best = alpha;
    try {
      for (const move of ordered(moves)) {
        const score = -look(applyMove(node, move), left - 1, -beta, -best, ply + 1);
        if (score >= beta) return score;
        best = Math.max(best, score);
      }
      return best;
    } finally {
      if (added) line.delete(key);
    }
  }

  function atDepth(d) {
    let alpha = -Infinity;
    let choice = root[0];
    for (const move of root) {
      const score = -look(applyMove(position, move), d - 1, -Infinity, -alpha, 1);
      if (score > alpha) {
        alpha = score;
        choice = move;
      }
    }
    return { move: choice, score: alpha || 0, depth: d }; // never "minus zero"
  }

  let result = null;
  for (let d = 1; d <= depth; d++) {
    if (d > 1 && now() >= deadline) break;
    mayStop = d > 1; // the first depth always finishes, so there is always a move
    try {
      result = atDepth(d);
    } catch (error) {
      if (error !== TIME_UP) throw error;
      break;
    }
    // Try the best move first next time.
    root.splice(root.indexOf(result.move), 1);
    root.unshift(result.move);
    if (Math.abs(result.score) > MATE - 1000) break;
  }
  return result;
}
