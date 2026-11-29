// The Master level's search: alpha-beta, one depth after another, with a memory
// of positions, a look at captures at the end, a memory of which moves have
// worked, and many ways of spending less time on moves that cannot matter.
import { isDeadPosition, legalMoves, parseFen, squareName } from '../../engine/index.js';
import {
  fromEngine, toUci, fromOf, toOf, flagOf, promotionOf, EN_PASSANT, PAWN, KING, QUEEN, MOVES,
} from './position.js';
import { evaluate } from './evaluate.js';
import { see } from './see.js';
import { createEarlier } from './earlier.js';
import { MATE } from '../score.js';

const INFINITE = MATE + 1;
const WON = MATE - 1000; // scores beyond this are mates
const MAX_PLY = 96;
const EXACT = 1;
const LOWER = 2;
const UPPER = 3;
const NO_EVAL = 32767;
const WORTH = [0, 100, 325, 335, 500, 975, 0];
const TIME_UP = Symbol('time up');
const LIMIT = 16384; // no move's record goes beyond this
const CORRECTIONS = 1 << 14;
const MOST_CORRECTION = 80 * 256;

// How much less deeply a late move is looked at.
const REDUCE = Array.from({ length: 64 }, (_, depth) => Int8Array.from({ length: 64 },
  (__, moves) => (depth && moves ? Math.floor(0.75 + (Math.log(depth) * Math.log(moves)) / 2.25) : 0)));

// `judge` says how good a position is: { evaluate(position) }.
export function createMaster({ bits = 20, judge: judging = { evaluate } } = {}) { // about 16 MB
  const size = 1 << bits;
  // The memory of positions: pairs of places, one kept for deep results.
  const locks = new Int32Array(size);
  const moves = new Int32Array(size);
  const scores = new Int32Array(size);
  const judged = new Int16Array(size);
  const depths = new Int8Array(size);
  const bounds = new Uint8Array(size); // 0: empty
  const ages = new Uint8Array(size);
  let generation = 0;

  const list = new Int32Array(MAX_PLY * MOVES);
  const rank = new Int32Array(MAX_PLY * MOVES);
  const killers = new Int32Array(MAX_PLY * 2);
  const history = new Int16Array(2 * 4096); // by side, from and to
  const taking = new Int16Array(16 * 64 * 8); // captures: piece, square, victim
  // How well a move has followed the move one and two places back.
  const after = [new Int16Array(1024 * 1024), new Int16Array(1024 * 1024)];
  const played = new Int16Array(MAX_PLY); // piece and square of each move on the way here
  const correction = new Int32Array(2 * CORRECTIONS); // by side and pawns
  const evals = new Int32Array(MAX_PLY + 2);
  const quiets = Array.from({ length: MAX_PLY }, () => new Int32Array(64));
  const takes = Array.from({ length: MAX_PLY }, () => new Int32Array(32));

  let board = null;
  let nodes = 0;
  let deadline = 0;
  let now = null;
  let mayStop = false;
  let late = false; // the time is up
  let rootDepth = 1;
  let before = null; // positions the game has been in
  const earlier = createEarlier((key) => {
    const { lo, hi } = fromEngine(parseFen(key));
    return [lo, hi];
  });

  function checkTime() {
    nodes += 1;
    if ((nodes & 255) === 0 && now() >= deadline) late = true;
    if (late && mayStop) throw TIME_UP;
  }

  const weigh = () => judging.evaluate(board);
  // Kept inside what the memory can hold, even on a board filled by hand.
  const judge = () => Math.max(-30000, Math.min(30000, weigh()));

  // A move-count draw is worth almost nothing, but not exactly zero: the side with
  // more on the board keeps it, in case the other side plays on instead of claiming.
  const lean = () => Math.max(-9, Math.min(9, Math.trunc(weigh() / 100))) || 0;

  // Mate scores are remembered as a distance from the position itself.
  const toStore = (score, ply) => (score > WON ? score + ply : score < -WON ? score - ply : score);
  const fromStore = (score, ply) => (score > WON ? score - ply : score < -WON ? score + ply : score);

  // Where this position is remembered, or -1.
  function probe() {
    const first = board.lo & (size - 2);
    if (bounds[first] && locks[first] === board.hi) return first;
    if (bounds[first + 1] && locks[first + 1] === board.hi) return first + 1;
    return -1;
  }

  function remember(depth, score, bound, move, ply, value) {
    let slot = probe();
    const same = slot >= 0;
    if (!same) {
      slot = board.lo & (size - 2);
      // The first place of a pair keeps the deepest result of this turn.
      if (bounds[slot] && ages[slot] === generation && depths[slot] > depth) slot += 1;
    } else if (depths[slot] > depth + 2 && bound !== EXACT && ages[slot] === generation) {
      return; // a deeper result about the same position is worth more
    }
    if (!same || move) moves[slot] = move;
    locks[slot] = board.hi;
    scores[slot] = toStore(score, ply);
    judged[slot] = value;
    depths[slot] = depth;
    bounds[slot] = bound;
    ages[slot] = generation;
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
  const barren = () => board.phase <= 1 && board.pawnLo === 0;

  // Whether the side to move has more than king and pawns.
  function pieces() {
    const { side } = board;
    const squares = board.board;
    for (let s = 0; s < 64; s++) {
      const piece = squares[s];
      if (piece && piece >> 3 === side && (piece & 7) !== PAWN && (piece & 7) !== KING) return true;
    }
    return false;
  }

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

  const victimOf = move => (flagOf(move) === EN_PASSANT ? PAWN : board.board[toOf(move)] & 7);
  const pieceTo = move => board.board[fromOf(move)] * 64 + toOf(move);
  const takingAt = move => pieceTo(move) * 8 + victimOf(move);

  // What is remembered about a quiet move here.
  function record(move, ply) {
    const at = pieceTo(move);
    let value = history[board.side * 4096 + (move & 4095)];
    if (ply >= 1 && played[ply - 1] >= 0) value += after[0][played[ply - 1] * 1024 + at];
    if (ply >= 2 && played[ply - 2] >= 0) value += after[1][played[ply - 2] * 1024 + at];
    return value;
  }

  // Gives each move a mark; the likely best are tried first.
  function mark(start, end, first, ply) {
    for (let i = start; i < end; i++) {
      const move = list[i];
      let value;
      if (move === first) value = 2_000_000_000;
      else if (isCapture(move) || promotionOf(move)) {
        const victim = victimOf(move);
        const attacker = board.board[fromOf(move)] & 7;
        const order = WORTH[victim] * 16 - attacker + (promotionOf(move) === QUEEN ? 15000 : 0)
          + (taking[takingAt(move)] >> 4);
        const losing = (!promotionOf(move) && WORTH[attacker] > WORTH[victim] && see(board, move) < 0)
          || (promotionOf(move) && promotionOf(move) !== QUEEN);
        value = losing ? -1_000_000_000 + order : 1_000_000_000 + order;
      } else if (move === killers[ply * 2]) value = 900_000_000;
      else if (move === killers[ply * 2 + 1]) value = 800_000_000;
      else value = record(move, ply);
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

  // Judging, nudged by what searching has shown about positions with these pawns.
  const correctionAt = () => board.side * CORRECTIONS + (board.pawnLo & (CORRECTIONS - 1));
  const corrected = value => Math.max(1 - WON, Math.min(WON - 1, value + (correction[correctionAt()] >> 8)));

  function learnCorrection(depth, difference) {
    const at = correctionAt();
    const weight = Math.min(16, depth + 1);
    const wanted = Math.max(-MOST_CORRECTION, Math.min(MOST_CORRECTION, difference * 256));
    correction[at] = ((correction[at] * (256 - weight) + wanted * weight) / 256) | 0;
  }

  // Captures and promotions are followed until the position is calm.
  function calm(alpha, beta, ply) {
    checkTime();
    if (barren()) return 0;
    // The first depth must finish, so when time is up it stops looking further.
    if (ply >= MAX_PLY - 2 || (late && !mayStop)) return weigh();
    const slot = probe();
    let first = 0;
    const trusted = board.halfmove < 80;
    if (slot >= 0) {
      first = moves[slot];
      if (trusted) {
        const score = fromStore(scores[slot], ply);
        const bound = bounds[slot];
        if (bound === EXACT || (bound === LOWER && score >= beta) || (bound === UPPER && score <= alpha)) return score;
      }
    }
    const check = board.inCheck();
    let best = -INFINITE;
    let raw = NO_EVAL;
    let stand = 0;
    if (!check) {
      raw = slot >= 0 && judged[slot] !== NO_EVAL ? judged[slot] : judge();
      stand = corrected(raw);
      if (stand >= beta) {
        if (slot < 0 && trusted) remember(0, stand, LOWER, 0, ply, raw);
        return stand;
      }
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
        // Even winning the piece for nothing would not be enough.
        if (!promotionOf(move) && stand + WORTH[victimOf(move)] + 180 <= alpha) continue;
        if (rank[i] < 0 && move !== first) continue; // a capture that loses material
      } else if (best > -WON && !isCapture(move) && tried > 2) continue;
      const at = pieceTo(move);
      if (!board.make(move)) continue;
      played[ply] = at;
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
    if (trusted) {
      remember(0, best, best >= beta ? LOWER : best > floor ? EXACT : UPPER, choice, ply, raw);
    }
    return best;
  }

  // How good the position is, looking `depth` moves ahead. `cut` marks places
  // where one good reply is expected; `skip` leaves one move out, to find out
  // whether it is the only good one.
  function look(depth, alpha, beta, ply, mayPass, cut, skip = 0) {
    const check = board.inCheck();
    // A check is followed one move further, within reason.
    if (check && !skip && ply < rootDepth * 2) depth += 1;
    checkTime();
    if (ply >= MAX_PLY - 2) return weigh();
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
    const slot = probe();
    let first = 0;
    let known = 0; // what the memory says, with how far and how surely
    let knownDepth = -1;
    let knownBound = 0;
    if (slot >= 0) {
      first = moves[slot];
      known = fromStore(scores[slot], ply);
      knownDepth = depths[slot];
      knownBound = bounds[slot];
      if (!full && !skip && trusted && knownDepth >= depth
        && (knownBound === EXACT || (knownBound === LOWER && known >= beta)
          || (knownBound === UPPER && known <= alpha))) return known;
    }

    let raw = NO_EVAL;
    let value = -INFINITE;
    if (!check) {
      raw = slot >= 0 && judged[slot] !== NO_EVAL ? judged[slot] : judge();
      value = corrected(raw);
    }
    evals[ply] = check ? (ply >= 2 ? evals[ply - 2] : -INFINITE) : value;
    const improving = !check && (ply < 2 || value > evals[ply - 2]);
    // A remembered score is a better guess than judging alone.
    const guess = slot >= 0 && !check && Math.abs(known) < WON
      && (knownBound === EXACT || (knownBound === LOWER && known > value)
        || (knownBound === UPPER && known < value)) ? known : value;
    killers[(ply + 2) * 2] = 0;
    killers[(ply + 2) * 2 + 1] = 0;

    if (!full && !check && !skip && Math.abs(beta) < WON) {
      // So far ahead that a few moves will not lose it all.
      if (depth <= 8 && guess - 75 * (depth - (improving ? 1 : 0)) >= beta) return (guess + beta) >> 1;
      // If doing nothing is already too good, a real move will be as well.
      // Not when only pawns are left: there, having to move can be the problem.
      if (mayPass && depth >= 3 && guess >= beta && value >= beta - 20 * depth && pieces()) {
        const less = 3 + (depth / 3 | 0) + Math.min(3, ((guess - beta) / 180) | 0);
        played[ply] = -1;
        board.makeNull();
        const score = -look(depth - 1 - less, -beta, -beta + 1, ply + 1, false, !cut);
        board.unmakeNull();
        if (score >= beta) return score >= WON ? beta : score;
      }
      // A capture that is far too good at a shallow look settles it.
      const need = beta + 180;
      if (depth >= 5 && !(knownDepth >= depth - 3 && known < need)) {
        const start = ply * MOVES;
        const end = board.generate(list, start, true);
        mark(start, end, first, ply);
        for (let i = start; i < end; i++) {
          const move = pick(i, end);
          if (see(board, move) < need - value) continue;
          const at = pieceTo(move);
          if (!board.make(move)) continue;
          played[ply] = at;
          let score = -calm(-need, -need + 1, ply + 1);
          if (score >= need) score = -look(depth - 4, -need, -need + 1, ply + 1, true, !cut);
          board.unmake();
          if (score >= need) {
            if (trusted) remember(depth - 3, score, LOWER, move, ply, raw);
            return score;
          }
        }
      }
    }
    // Nothing is known about this position yet: a shallower look will teach us.
    if (depth >= 4 && !first && !skip) depth -= 1;

    // Is the remembered move the only good one? Then it is looked at further.
    let longer = 0;
    if (depth >= 7 && !skip && first && ply < rootDepth * 2 && knownDepth >= depth - 3
      && knownBound !== UPPER && Math.abs(known) < WON) {
      const bar = known - 2 * depth;
      const score = look((depth - 1) >> 1, bar - 1, bar, ply, false, cut, first);
      if (score < bar) {
        longer = !full && score < bar - 24 && ply < rootDepth ? 2 : 1;
      } else if (bar >= beta) {
        return bar; // several moves are good enough
      } else if (known >= beta) {
        longer = -1;
      }
      evals[ply] = check ? evals[ply] : value;
    }

    const side = board.side;
    const start = ply * MOVES;
    const end = board.generate(list, start);
    mark(start, end, first, ply);
    const quietFirst = first !== 0 && isCapture(first);
    let best = claim;
    let choice = 0;
    let tried = 0;
    let quietCount = 0;
    let takeCount = 0;
    const floor = alpha;
    for (let i = start; i < end; i++) {
      const move = pick(i, end);
      if (move === skip) continue;
      const capture = isCapture(move);
      const quiet = !capture && !promotionOf(move);
      const order = rank[i];
      const past = quiet ? record(move, ply) : 0;
      // Moves that lose material are skipped near the end of a line.
      if (!full && !check && capture && order < 0 && depth <= 6 && tried && best > -WON
        && see(board, move) < -90 * depth) continue;
      const at = pieceTo(move);
      const takenAt = capture ? takingAt(move) : -1;
      if (!board.make(move)) continue;
      const gives = board.inCheck();
      if (!full && !check && !gives && quiet && tried && best > -WON) {
        // Late quiet moves, moves that have often failed, and moves that cannot
        // catch up are skipped.
        const nearly = Math.max(0, depth - 1 - REDUCE[Math.min(63, depth)][Math.min(63, tried)]);
        if ((depth <= 8 && quietCount >= (3 + depth * depth) * (improving ? 1 : 0.55))
          || (depth <= 4 && past < -3500 * depth)
          || (nearly <= 6 && value + 110 + 90 * nearly <= alpha)) {
          board.unmake();
          continue;
        }
        if (nearly <= 6) {
          // Or that simply put a piece where it is lost.
          board.unmake();
          if (see(board, move) < -30 - 20 * nearly * nearly) continue;
          board.make(move);
        }
      }
      played[ply] = at;
      tried += 1;
      if (quiet) {
        if (quietCount < 64) quiets[ply][quietCount++] = move;
      } else if (capture && takeCount < 32) takes[ply][takeCount++] = takenAt;
      const next = depth - 1 + (move === first ? longer : 0);
      let score;
      if (tried === 1) {
        score = -look(next, -beta, -alpha, ply + 1, true, full ? false : !cut);
      } else {
        let less = 0;
        if (depth >= 3 && tried > (full ? 3 : 1) && (quiet || order < 0)) {
          less = REDUCE[Math.min(63, depth)][Math.min(63, tried)];
          if (full) less -= 1;
          if (cut) less += 1;
          if (gives || check) less -= 1;
          if (order >= 800_000_000 && quiet) less -= 1;
          if (!improving) less += 1;
          if (quiet && quietFirst) less += 1;
          if (quiet) less -= Math.max(-2, Math.min(2, (past / 12000) | 0));
          less = Math.max(0, Math.min(depth - 2, less));
        }
        // First only asked: "are you better than the best so far?"
        score = -look(next - less, -alpha - 1, -alpha, ply + 1, true, true);
        if (score > alpha && less) score = -look(next, -alpha - 1, -alpha, ply + 1, true, !cut);
        if (score > alpha && score < beta) score = -look(next, -beta, -alpha, ply + 1, true, false);
      }
      board.unmake();
      if (score > best) {
        best = score;
        if (score > alpha) {
          alpha = score;
          choice = move;
          if (score >= beta) {
            reward(move, depth, ply, side, quietCount, takeCount);
            break;
          }
        }
      }
    }
    if (!tried) return skip ? alpha : check ? ply - MATE : 0;
    const bound = best >= beta ? LOWER : best > floor ? EXACT : UPPER;
    if (!skip) {
      if (!check && (!choice || (!isCapture(choice) && !promotionOf(choice))) && Math.abs(best) < WON
        && !(bound === LOWER && best <= value) && !(bound === UPPER && best >= value)) {
        learnCorrection(depth, best - raw);
      }
      if (trusted) remember(depth, best, bound, choice, ply, raw);
    }
    return best;
  }

  // Raises or lowers a record, never past the limit.
  function nudge(table, at, change) {
    table[at] += change - ((table[at] * Math.abs(change)) / LIMIT | 0);
  }

  // The move that was too good is tried earlier next time; the ones tried
  // before it, later.
  function reward(best, depth, ply, side, quietCount, takeCount) {
    const bonus = Math.min(1800, depth * depth * 10 + 20 * depth);
    const quiet = !isCapture(best) && !promotionOf(best);
    if (quiet) {
      if (killers[ply * 2] !== best) {
        killers[ply * 2 + 1] = killers[ply * 2];
        killers[ply * 2] = best;
      }
      for (let i = 0; i < quietCount; i++) {
        const move = quiets[ply][i];
        const change = move === best ? bonus : -bonus;
        const at = pieceTo(move);
        nudge(history, side * 4096 + (move & 4095), change);
        if (ply >= 1 && played[ply - 1] >= 0) nudge(after[0], played[ply - 1] * 1024 + at, change);
        if (ply >= 2 && played[ply - 2] >= 0) nudge(after[1], played[ply - 2] * 1024 + at, change);
      }
    }
    const taken = !quiet && isCapture(best) ? takingAt(best) : -1;
    for (let i = 0; i < takeCount; i++) {
      nudge(taking, takes[ply][i], takes[ply][i] === taken ? bonus : -bonus);
    }
  }

  // One full look at every first move, `depth` moves deep.
  function atRoot(root, depth, alpha, beta, progress) {
    let best = -INFINITE;
    for (let i = 0; i < root.length; i++) {
      const move = root[i];
      const quiet = !isCapture(move) && !promotionOf(move);
      played[0] = pieceTo(move);
      board.make(move);
      let score;
      if (i === 0) score = -look(depth - 1, -beta, -alpha, 1, true, false);
      else {
        let less = 0;
        if (depth >= 3 && i >= 3 && quiet && !board.inCheck()) {
          less = Math.max(0, Math.min(depth - 2, REDUCE[Math.min(63, depth)][Math.min(63, i)] - 1));
        }
        score = -look(depth - 1 - less, -alpha - 1, -alpha, 1, true, true);
        if (score > alpha && less) score = -look(depth - 1, -alpha - 1, -alpha, 1, true, true);
        if (score > alpha && score < beta) score = -look(depth - 1, -beta, -alpha, 1, true, false);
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

  function toFront(root, move) {
    root.splice(root.indexOf(move), 1);
    root.unshift(move);
  }

  return {
    // The same shape of answer as the other search: { move, score, depth }.
    // `timeMs` is never passed; usually about two thirds of it is used, more when
    // the best move keeps changing. `thinkingAhead` is for use of the other
    // player's time: it adds to what is remembered and forgets nothing.
    search(position, {
      timeMs = 3000, depth = 64, seen = new Set(), random = Math.random,
      now: clock = () => performance.now(), thinkingAhead = false,
    } = {}) {
      now = clock;
      const started = now();
      deadline = started + timeMs;
      board = fromEngine(position);
      if (isDeadPosition(position) || legalMoves(position).length === 0) return null;
      before = earlier(seen);
      nodes = 0;
      late = false;
      if (!thinkingAhead) {
        generation = (generation + 1) & 255;
        killers.fill(0);
        for (let i = 0; i < history.length; i++) history[i] >>= 1;
      }

      const root = board.legal();
      for (let i = root.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [root[i], root[j]] = [root[j], root[i]];
      }
      // Captures first on the very first look.
      root.sort((a, b) => Number(isCapture(b)) - Number(isCapture(a)));
      const slot = probe();
      if (slot >= 0 && root.includes(moves[slot])) toFront(root, moves[slot]);

      let move = root[0];
      let score = 0;
      let reached = 0;
      let steady = 0; // depths in a row with the same best move
      for (let d = 1; d <= Math.min(depth, MAX_PLY - 4); d++) {
        mayStop = d > 1;
        rootDepth = d;
        const progress = { move: 0, score: 0 };
        let band = d >= 5 ? 20 : INFINITE;
        let alpha = Math.max(-INFINITE, score - band);
        let beta = Math.min(INFINITE, score + band);
        try {
          // Looking in a narrow band around the last score is quicker; widen it
          // when the answer falls outside.
          for (;;) {
            const found = atRoot(root, d, alpha, beta, progress);
            if (found <= alpha && alpha > -INFINITE) {
              band *= 2;
              beta = (alpha + beta) >> 1;
              alpha = band > 900 ? -INFINITE : found - band;
            } else if (found >= beta && beta < INFINITE) {
              band *= 2;
              beta = band > 900 ? INFINITE : found + band;
              toFront(root, progress.move);
            } else break;
          }
        } catch (error) {
          if (error !== TIME_UP) throw error;
          // A better move found before time ran out still counts. The board was
          // left in the middle of a line, but it is not used again.
          if (progress.move) ({ move, score } = progress);
          break;
        }
        const fell = score - progress.score;
        steady = progress.move === move ? steady + 1 : 0;
        ({ move, score } = progress);
        reached = d;
        toFront(root, move);
        // A forced mate is found: looking further cannot help.
        if (Math.abs(score) > WON && d >= MATE - Math.abs(score)) break;
        if (root.length === 1) break;
        let share = 0.65 * (steady >= 6 ? 0.65 : steady >= 3 ? 0.85 : steady === 0 ? 1.3 : 1);
        if (d >= 5 && fell > 30) share *= 1.35;
        if (!thinkingAhead && now() - started > timeMs * Math.min(0.85, share)) break;
      }
      const uci = toUci(move);
      const answer = legalMoves(position).find(
        m => squareName(m.from) + squareName(m.to) + (m.promotion?.toLowerCase() ?? '') === uci);
      return { move: answer, score: score || 0, depth: reached, nodes };
    },
  };
}
