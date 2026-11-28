// Looking ahead: alpha-beta search with a memory of positions already seen.
import { applyMove, isDeadPosition } from '../engine/index.js';
import { evaluate, VALUES } from './evaluate.js';
import { fastMoves, sharpMoves, kingAttacked } from './movegen.js';
import { hashOf, hashOfKey } from './hash.js';
import { createTable, EXACT, LOWER, UPPER } from './table.js';
import { createOrdering } from './order.js';
import { MATE, isMateScore } from './score.js';

export { MATE };

const EXTRA_DEPTH = 10; // how far the look at captures may go
const MARGIN = 200; // a capture that cannot reach this close to useful is skipped
const SELECTIVE_FROM = 5; // searches this deep may skip unlikely lines
const TIME_UP = Symbol('time up');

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

// Dead positions are only possible with very little on the board.
function mightBeDead({ board }) {
  let pieces = 0;
  let other = 0; // pieces that are neither king nor pawn
  let pawns = 0;
  for (const piece of board) {
    if (!piece || piece === 'K' || piece === 'k') continue;
    pieces += 1;
    if (piece === 'P' || piece === 'p') pawns += 1;
    else other += 1;
  }
  return pieces <= 1 || other === 0 || (pawns === 0 && other <= 4);
}

// Whether the side to move has more than king and pawns.
const hasPieces = ({ board, turn }) => board.some(piece => piece
  && (piece === piece.toUpperCase()) === (turn === 'w') && !'KP'.includes(piece.toUpperCase()));

// The same position with the other side to move: "what if I did nothing?"
const passed = node => ({
  ...node, turn: node.turn === 'w' ? 'b' : 'w', ep: null, halfmove: 0,
});

export function search(position, {
  depth, quiet = false, drawAware = false, timeMs = 1000,
  seen = new Set(), now = () => performance.now(), random = Math.random,
  table = createTable(),
}) {
  const ordering = createOrdering();
  let root = ordering.sort(shuffled(fastMoves(position), random));
  if (root.length === 0) return null;
  const deadline = now() + timeMs;
  const before = new Set([...seen].map(hashOfKey)); // positions the game has been in
  const line = new Set(); // positions on the way to the one being searched
  const selective = depth >= SELECTIVE_FROM;
  let rootDepth = 1;
  let mayStop = false;

  function checkTime() {
    if (mayStop && now() >= deadline) throw TIME_UP;
  }

  // Captures and promotions are followed until the position is calm.
  function calm(node, alpha, beta, ply, extra) {
    checkTime();
    const check = kingAttacked(node);
    const { moves, stuck } = sharpMoves(node, check);
    if (stuck) return check ? -MATE + ply : 0;
    // The first depth must finish, so when time is up it stops looking further.
    if (extra >= EXTRA_DEPTH || (!mayStop && now() >= deadline)) return evaluate(node);
    let best = alpha;
    let stand = -Infinity;
    if (!check) {
      stand = evaluate(node);
      if (stand >= beta) return stand;
      best = Math.max(best, stand);
    }
    for (const move of ordering.sort(moves)) {
      // Even winning the piece for nothing would not be enough.
      if (!check && !move.promotion
        && stand + VALUES[move.captured.toUpperCase()] + MARGIN <= best) continue;
      const score = -calm(applyMove(node, move), -beta, -best, ply + 1, extra + 1);
      if (score >= beta) return score;
      best = Math.max(best, score);
    }
    return best;
  }

  const isMate = node => kingAttacked(node) && fastMoves(node, true).length === 0;

  function look(node, left, alpha, beta, ply, mayPass) {
    checkTime();
    const key = hashOf(node);
    if (drawAware) {
      // A repeat needs at least four moves without a capture or pawn move.
      if (node.halfmove >= 4 && (before.has(key) || line.has(key))) return 0;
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
    if (mightBeDead(node) && isDeadPosition(node)) return 0;
    const check = kingAttacked(node);
    // A check is followed one move further, within reason.
    if (check && selective && ply < rootDepth * 2) left += 1;
    if (left <= 0) {
      if (quiet) return calm(node, alpha, beta, ply, 0);
      if (isMate(node)) return -MATE + ply;
      return Math.max(claim, evaluate(node));
    }

    // Close to the fifty-move limit an old score may no longer be true.
    const trusted = !drawAware || node.halfmove < 80;
    const known = table.read(key, ply);
    if (trusted && known && known.depth >= left) {
      if (known.bound === EXACT) return known.score;
      if (known.bound === LOWER && known.score >= beta) return known.score;
      if (known.bound === UPPER && known.score <= alpha) return known.score;
    }

    // If doing nothing is already too good, a real move will be as well.
    // Not in pawn endings, where having to move can be the whole problem.
    if (selective && mayPass && !check && left >= 3 && Number.isFinite(beta)
      && !isMateScore(beta) && hasPieces(node) && evaluate(node) >= beta) {
      const score = -look(passed(node), left - 3, -beta, -beta + 1, ply + 1, false);
      if (score >= beta) return beta;
    }

    const moves = ordering.sort(fastMoves(node, check), { first: known?.move, ply });
    if (moves.length === 0) return check ? -MATE + ply : 0;
    const added = !line.has(key);
    if (added) line.add(key);
    let best = alpha;
    let choice = null;
    try {
      for (let i = 0; i < moves.length; i++) {
        const move = moves[i];
        const child = applyMove(node, move);
        let score;
        if (i === 0 || !Number.isFinite(best)) {
          score = -look(child, left - 1, -beta, -best, ply + 1, true);
        } else {
          // Later moves are first only asked: "are you better than the best?"
          const late = selective && left >= 3 && i >= 3 && !check
            && !move.captured && !move.promotion && !kingAttacked(child);
          const less = late ? (i >= 12 && left >= 6 ? 2 : 1) : 0;
          score = -look(child, left - 1 - less, -best - 1, -best, ply + 1, true);
          if (score > best && (less || score < beta)) {
            score = -look(child, left - 1, -beta, -best, ply + 1, true);
          }
        }
        if (score >= beta) {
          ordering.reward(move, left, ply);
          if (trusted) table.write(key, { depth: left, score, bound: LOWER, move, ply });
          return score;
        }
        if (score > best) {
          best = score;
          choice = move;
        }
      }
      if (trusted && Number.isFinite(best)) {
        table.write(key, {
          depth: left, score: best, bound: choice ? EXACT : UPPER, move: choice, ply,
        });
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
      const child = applyMove(position, move);
      let score;
      if (!Number.isFinite(alpha)) score = -look(child, d - 1, -Infinity, -alpha, 1, true);
      else {
        score = -look(child, d - 1, -alpha - 1, -alpha, 1, true);
        if (score > alpha) score = -look(child, d - 1, -Infinity, -alpha, 1, true);
      }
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
    rootDepth = d;
    try {
      result = atDepth(d);
    } catch (error) {
      if (error !== TIME_UP) throw error;
      break;
    }
    // Try the best move first next time.
    root = [result.move, ...root.filter(move => move !== result.move)];
    if (isMateScore(result.score)) break;
  }
  return result;
}
