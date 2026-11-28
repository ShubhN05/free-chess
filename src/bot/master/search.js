// The Master level's search: alpha-beta, one depth after another, with a memory
// of positions, a look at captures at the end, and several ways of spending less
// time on moves that cannot matter.
import { isDeadPosition, legalMoves, parseFen, squareName } from '../../engine/index.js';
import {
  fromEngine, toUci, fromOf, toOf, flagOf, promotionOf, EN_PASSANT, PAWN, KING, QUEEN, MOVES,
} from './position.js';
import { evaluate } from './evaluate.js';
import { see } from './see.js';
import { MATE } from '../score.js';

const INFINITE = MATE + 1;
const WON = MATE - 1000; // scores beyond this are mates
const MAX_PLY = 96;
const EXACT = 1;
const LOWER = 2;
const UPPER = 3;
const WORTH = [0, 100, 325, 335, 500, 975, 0];
const TIME_UP = Symbol('time up');

// How much less deeply a late quiet move is looked at.
const REDUCE = Array.from({ length: 64 }, (_, depth) => Int8Array.from({ length: 64 },
  (__, moves) => (depth && moves ? Math.floor(0.8 + (Math.log(depth) * Math.log(moves)) / 2.35) : 0)));

export function createMaster({ bits = 19 } = {}) { // 2^19 places: about 7 MB
  const size = 1 << bits;
  const locks = new Int32Array(size);
  const moves = new Int32Array(size);
  const scores = new Int32Array(size);
  const depths = new Int8Array(size);
  const bounds = new Uint8Array(size);

  const list = new Int32Array(MAX_PLY * MOVES);
  const rank = new Int32Array(MAX_PLY * MOVES);
  const killers = new Int32Array(MAX_PLY * 2);
  const history = new Int32Array(2 * 4096);
  const evals = new Int32Array(MAX_PLY + 2);
  const quiets = Array.from({ length: MAX_PLY }, () => new Int32Array(64));

  let board = null;
  let nodes = 0;
  let deadline = 0;
  let now = null;
  let mayStop = false;
  let late = false; // the time is up
  let rootDepth = 1;
  let before = null; // positions the game has been in

  function checkTime() {
    nodes += 1;
    if ((nodes & 255) === 0 && now() >= deadline) late = true;
    if (late && mayStop) throw TIME_UP;
  }

  // A move-count draw is worth almost nothing, but not exactly zero: the side with
  // more on the board keeps it, in case the other side plays on instead of claiming.
  const lean = () => Math.max(-9, Math.min(9, Math.trunc(evaluate(board) / 100))) || 0;

  // Mate scores are remembered as a distance from the position itself.
  const toStore = (score, ply) => (score > WON ? score + ply : score < -WON ? score - ply : score);
  const fromStore = (score, ply) => (score > WON ? score - ply : score < -WON ? score + ply : score);

  function remember(depth, score, bound, move, ply) {
    const slot = board.lo & (size - 1);
    const same = locks[slot] === board.hi;
    // A deeper result about the same position is worth more than a shallower one.
    if (same && depths[slot] > depth + 2 && bound !== EXACT) return;
    if (!same || move) moves[slot] = move;
    locks[slot] = board.hi;
    scores[slot] = toStore(score, ply);
    depths[slot] = depth;
    bounds[slot] = bound;
  }

  // Seen before, in the game or on the way here: taken as a draw.
  function repeated() {
    const { keys, ply, lo, hi } = board;
    const back = Math.min(ply, board.halfmove);
    for (let i = 4; i <= back; i += 2) {
      if (keys[(ply - i) * 2] === lo && keys[(ply - i) * 2 + 1] === hi) return true;
    }
    return board.halfmove >= 4 && before.get(lo) === hi;
  }

  // Only kings, or a king and one knight or bishop: nobody can mate.
  const barren = () => board.phase <= 1 && !board.board.some(p => (p & 7) === PAWN);

  function hasMove(ply) {
    const start = ply * MOVES;
    const end = board.generate(list, start);
    for (let i = start; i < end; i++) {
      if (board.make(list[i])) {
        board.unmake();
        return true;
      }
    }
    return false;
  }

  function isCapture(move) {
    return board.board[toOf(move)] !== 0 || flagOf(move) === EN_PASSANT;
  }

  // Gives each move a mark; the likely best are tried first.
  function mark(start, end, first, ply) {
    const side = board.side;
    for (let i = start; i < end; i++) {
      const move = list[i];
      let value;
      if (move === first) value = 2_000_000_000;
      else if (isCapture(move) || promotionOf(move)) {
        const victim = flagOf(move) === EN_PASSANT ? PAWN : board.board[toOf(move)] & 7;
        const attacker = board.board[fromOf(move)] & 7;
        const order = WORTH[victim] * 16 - attacker + (promotionOf(move) === QUEEN ? 15000 : 0);
        const losing = (!promotionOf(move) && WORTH[attacker] > WORTH[victim] && see(board, move) < 0)
          || (promotionOf(move) && promotionOf(move) !== QUEEN);
        value = losing ? -1_000_000_000 + order : 1_000_000_000 + order;
      } else if (move === killers[ply * 2]) value = 900_000_000;
      else if (move === killers[ply * 2 + 1]) value = 800_000_000;
      else value = history[side * 4096 + (move & 4095)];
      rank[i] = value;
    }
  }

  // The best of the moves not yet tried, moved to place `i`.
  function pick(i, end) {
    let best = i;
    for (let j = i + 1; j < end; j++) if (rank[j] > rank[best]) best = j;
    const move = list[best];
    const value = rank[best];
    list[best] = list[i];
    rank[best] = rank[i];
    list[i] = move;
    rank[i] = value;
    return move;
  }

  // Captures and promotions are followed until the position is calm.
  function calm(alpha, beta, ply) {
    checkTime();
    if (barren()) return 0;
    // The first depth must finish, so when time is up it stops looking further.
    if (ply >= MAX_PLY - 2 || (late && !mayStop)) return evaluate(board);
    const slot = board.lo & (size - 1);
    let first = 0;
    if (locks[slot] === board.hi) {
      first = moves[slot];
      if (board.halfmove < 80) {
        const score = fromStore(scores[slot], ply);
        const bound = bounds[slot];
        if (bound === EXACT || (bound === LOWER && score >= beta) || (bound === UPPER && score <= alpha)) return score;
      }
    }
    const check = board.inCheck();
    let best = -INFINITE;
    let stand = 0;
    if (!check) {
      stand = evaluate(board);
      if (stand >= beta) return stand;
      best = stand;
      if (stand > alpha) alpha = stand;
    }
    const start = ply * MOVES;
    const end = board.generate(list, start, !check);
    mark(start, end, first, ply);
    let tried = 0;
    let choice = 0;
    const floor = alpha;
    for (let i = start; i < end; i++) {
      const move = pick(i, end);
      if (!check) {
        const victim = flagOf(move) === EN_PASSANT ? PAWN : board.board[toOf(move)] & 7;
        // Even winning the piece for nothing would not be enough.
        if (!promotionOf(move) && stand + WORTH[victim] + 180 <= alpha) continue;
        if (rank[i] < 0 && move !== first) continue; // a capture that loses material
      }
      if (!board.make(move)) continue;
      tried += 1;
      const score = -calm(-beta, -alpha, ply + 1);
      board.unmake();
      if (score > best) {
        best = score;
        if (score > alpha) {
          alpha = score;
          choice = move;
          if (score >= beta) break;
        }
      }
    }
    if (check && !tried) return ply - MATE;
    if (board.halfmove < 80) {
      remember(0, best, best >= beta ? LOWER : best > floor ? EXACT : UPPER, choice, ply);
    }
    return best;
  }

  function look(depth, alpha, beta, ply, mayPass) {
    const check = board.inCheck();
    // A check is followed one move further, within reason.
    if (check && ply < rootDepth * 2) depth += 1;
    checkTime();
    if (ply >= MAX_PLY - 2) return evaluate(board);
    if (board.halfmove >= 4 && repeated()) return 0;
    if (barren()) return 0;
    let claim = -INFINITE;
    if (board.halfmove >= 100) {
      if (check && !hasMove(ply)) return ply - MATE;
      claim = lean();
      if (board.halfmove >= 150) return claim;
      // The side to move may claim the draw, or play on and take something.
      if (claim >= beta) return claim;
      if (alpha < claim) alpha = claim;
    }
    if (depth <= 0) return calm(alpha, beta, ply);
    // No line can be better than a mate already found nearer the start.
    alpha = Math.max(alpha, ply - MATE);
    beta = Math.min(beta, MATE - ply - 1);
    if (alpha >= beta) return alpha;

    const full = beta - alpha > 1; // part of the main line
    const trusted = board.halfmove < 80;
    const slot = board.lo & (size - 1);
    let first = 0;
    if (locks[slot] === board.hi) {
      first = moves[slot];
      if (!full && trusted && depths[slot] >= depth) {
        const score = fromStore(scores[slot], ply);
        const bound = bounds[slot];
        if (bound === EXACT || (bound === LOWER && score >= beta) || (bound === UPPER && score <= alpha)) return score;
      }
    }

    const value = check ? -INFINITE : evaluate(board);
    evals[ply] = value;
    const improving = !check && (ply < 2 || value > evals[ply - 2]);

    if (!full && !check && Math.abs(beta) < WON) {
      // So far ahead that a few moves will not lose it all.
      if (depth <= 7 && value - 80 * (depth - (improving ? 1 : 0)) >= beta) return value;
      // If doing nothing is already too good, a real move will be as well.
      // Not when only pawns are left: there, having to move can be the problem.
      if (mayPass && depth >= 3 && value >= beta && pieces()) {
        const less = 3 + (depth >> 2) + Math.min(2, ((value - beta) / 200) | 0);
        board.makeNull();
        const score = -look(depth - 1 - less, -beta, -beta + 1, ply + 1, false);
        board.unmakeNull();
        if (score >= beta) return score >= WON ? beta : score;
      }
    }
    // Nothing is known about this position yet: a shallower look will teach us.
    if (depth >= 4 && !first) depth -= 1;

    const side = board.side;
    const start = ply * MOVES;
    const end = board.generate(list, start);
    mark(start, end, first, ply);
    let best = claim;
    let choice = 0;
    let tried = 0;
    let quietCount = 0;
    const floor = alpha;
    for (let i = start; i < end; i++) {
      const move = pick(i, end);
      const capture = isCapture(move);
      const quiet = !capture && !promotionOf(move);
      const order = rank[i];
      // Moves that lose material are skipped near the end of a line.
      if (!full && !check && capture && order < 0 && depth <= 5 && tried && best > -WON
        && see(board, move) < -90 * depth) continue;
      if (!board.make(move)) continue;
      const gives = board.inCheck();
      if (!full && !check && !gives && quiet && tried && best > -WON) {
        // Late quiet moves, and quiet moves that cannot catch up, are skipped.
        if ((depth <= 5 && quietCount >= 3 + depth * depth * (improving ? 1 : 0.6))
          || (depth <= 6 && value + 110 + 100 * depth <= alpha)) {
          board.unmake();
          continue;
        }
      }
      tried += 1;
      if (quiet && quietCount < 64) quiets[ply][quietCount++] = move;
      let score;
      if (tried === 1) {
        score = -look(depth - 1, -beta, -alpha, ply + 1, true);
      } else {
        let less = 0;
        if (depth >= 3 && tried > 2 && (quiet || order < 0)) {
          less = REDUCE[Math.min(63, depth)][Math.min(63, tried)];
          if (full) less -= 1;
          if (gives || check) less -= 1;
          if (order >= 800_000_000 && quiet) less -= 1;
          if (!improving) less += 1;
          if (quiet) less -= Math.max(-2, Math.min(2, (history[side * 4096 + (move & 4095)] / 6000) | 0));
          less = Math.max(0, Math.min(depth - 2, less));
        }
        // First only asked: "are you better than the best so far?"
        score = -look(depth - 1 - less, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && less) score = -look(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && score < beta) score = -look(depth - 1, -beta, -alpha, ply + 1, true);
      }
      board.unmake();
      if (score > best) {
        best = score;
        if (score > alpha) {
          alpha = score;
          choice = move;
          if (score >= beta) {
            if (quiet) reward(move, depth, ply, side, quietCount);
            break;
          }
        }
      }
    }
    if (!tried) return check ? ply - MATE : 0;
    if (trusted) {
      remember(depth, best, best >= beta ? LOWER : best > floor ? EXACT : UPPER, choice, ply);
    }
    return best;
  }

  // Whether the side to move has more than king and pawns.
  function pieces() {
    const { side } = board;
    return board.board.some(p => p && p >> 3 === side && (p & 7) !== PAWN && (p & 7) !== KING);
  }

  // A quiet move that was too good is tried earlier next time; the ones tried
  // before it, later.
  function reward(move, depth, ply, side, quietCount) {
    if (killers[ply * 2] !== move) {
      killers[ply * 2 + 1] = killers[ply * 2];
      killers[ply * 2] = move;
    }
    const bonus = Math.min(1600, depth * depth * 8);
    for (let i = 0; i < quietCount; i++) {
      const other = quiets[ply][i];
      const change = other === move ? bonus : -bonus;
      const at = side * 4096 + (other & 4095);
      history[at] += change - ((history[at] * Math.abs(change)) / 16384 | 0);
    }
  }

  // One full look at every first move, `depth` moves deep.
  function atRoot(root, depth, alpha, beta, progress) {
    let best = -INFINITE;
    for (let i = 0; i < root.length; i++) {
      const move = root[i];
      board.make(move);
      let score;
      if (i === 0) score = -look(depth - 1, -beta, -alpha, 1, true);
      else {
        const less = depth >= 4 && i >= 4 && !isCaptureBefore(move) && !board.inCheck() ? 1 : 0;
        score = -look(depth - 1 - less, -alpha - 1, -alpha, 1, true);
        if (score > alpha) score = -look(depth - 1, -beta, -alpha, 1, true);
      }
      board.unmake();
      if (score > best) best = score;
      if (score > alpha) {
        alpha = score;
        progress.move = move;
        progress.score = score;
        if (score >= beta) break;
      }
    }
    return best;
  }

  // For a move already made: was it a capture or promotion?
  function isCaptureBefore(move) {
    return board.undo[(board.ply - 1) * 12 + 1] !== 0 || promotionOf(move) !== 0;
  }

  return {
    // The same shape of answer as the other search: { move, score, depth }.
    search(position, {
      timeMs = 3000, depth = 64, seen = new Set(), random = Math.random,
      now: clock = () => performance.now(),
    } = {}) {
      now = clock;
      const started = now();
      deadline = started + timeMs;
      board = fromEngine(position);
      if (isDeadPosition(position) || legalMoves(position).length === 0) return null;
      before = new Map([...seen].map((key) => {
        const earlier = fromEngine(parseFen(key));
        return [earlier.lo, earlier.hi];
      }));
      nodes = 0;
      late = false;
      killers.fill(0);
      for (let i = 0; i < history.length; i++) history[i] >>= 2;

      const root = board.legal();
      for (let i = root.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [root[i], root[j]] = [root[j], root[i]];
      }
      // Captures first on the very first look.
      root.sort((a, b) => Number(isCapture(b)) - Number(isCapture(a)));

      let move = root[0];
      let score = 0;
      let reached = 0;
      for (let d = 1; d <= Math.min(depth, MAX_PLY - 4); d++) {
        mayStop = d > 1;
        rootDepth = d;
        const progress = { move: 0, score: 0 };
        let band = d >= 5 ? 28 : INFINITE;
        let alpha = Math.max(-INFINITE, score - band);
        let beta = Math.min(INFINITE, score + band);
        try {
          // Looking in a narrow band around the last score is quicker; widen it
          // when the answer falls outside.
          for (;;) {
            const found = atRoot(root, d, alpha, beta, progress);
            if (found <= alpha && alpha > -INFINITE) {
              band *= 3;
              alpha = band > 900 ? -INFINITE : found - band;
            } else if (found >= beta && beta < INFINITE) {
              band *= 3;
              beta = band > 900 ? INFINITE : found + band;
              root.splice(root.indexOf(progress.move), 1);
              root.unshift(progress.move);
            } else break;
          }
        } catch (error) {
          if (error !== TIME_UP) throw error;
          // A better move found before time ran out still counts. The board was
          // left in the middle of a line, but it is not used again.
          if (progress.move) ({ move, score } = progress);
          break;
        }
        ({ move, score } = progress);
        reached = d;
        root.splice(root.indexOf(move), 1);
        root.unshift(move);
        // A forced mate is found: looking further cannot help.
        if (Math.abs(score) > WON && d >= MATE - Math.abs(score)) break;
        if (now() - started > timeMs * 0.55 || root.length === 1) break;
      }
      const uci = toUci(move);
      const answer = legalMoves(position).find(
        m => squareName(m.from) + squareName(m.to) + (m.promotion?.toLowerCase() ?? '') === uci);
      return { move: answer, score: score || 0, depth: reached, nodes };
    },
  };
}
