// How good a position is for the side to move, in hundredths of a pawn.
//
// The score is a long sum: each thing noticed on the board (features.js) has a
// middle game number and an endgame number (weights.js), and the two sums are
// blended by how much material is left. The numbers were learned from the
// engine's own games.
import {
  PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  KNIGHT_TO, KING_TO, RAYS, PAWN_HITS,
} from './position.js';
import { F, DANGER_STEPS } from './features.js';
import { PACKED } from './tables.js';

// Who attacks a square, one mark for each kind of piece.
const BY_PAWN = 1;
const TWICE = 128; // more than one piece attacks it
const BY = [0, BY_PAWN, 2, 4, 8, 16, 32];
const BY_MINOR = BY[KNIGHT] | BY[BISHOP];
const ATTACK_UNITS = [0, 0, 2, 2, 3, 5]; // pressure on the squares round a king

const fileGap = (a, b) => Math.abs((a & 7) - (b & 7));
const rankGap = (a, b) => Math.abs((a >> 3) - (b >> 3));
const steps = (a, b) => Math.max(fileGap(a, b), rankGap(a, b));
const isDark = s => ((s & 7) + (s >> 3)) % 2 === 0;

// Working space, reused so that judging a position makes no new objects.
const pawnSquares = [new Int8Array(64), new Int8Array(64)]; // any position set up by hand
const pawnCount = [0, 0];
const pieceSquares = [new Int8Array(64), new Int8Array(64)];
const pieceCount = [0, 0];
const pawnsOn = [new Int8Array(10), new Int8Array(10)]; // pawns per file, from 1
const shade = [new Int8Array(2), new Int8Array(2)]; // pawns on light and dark squares
const attacks = [new Uint8Array(64), new Uint8Array(64)];
const ring = [new Uint8Array(64), new Uint8Array(64)]; // squares round each king
const count = [new Int8Array(8), new Int8Array(8)];
const pressure = [0, 0]; // pieces bearing on the enemy king
const units = [0, 0];
const checks = new Int8Array(4);

// While learning, what was noticed is written down here, White's counting up.
let trace = null;

// One term, `times` over: both of its numbers packed into one.
function term(index, times) {
  if (trace !== null) trace[index] += times;
  return Math.imul(PACKED[index], times);
}

const CACHE = 1 << 14;
const cacheKey = new Int32Array(CACHE);
const cacheScore = new Int32Array(CACHE);
const cachePassLow = new Int32Array(CACHE);
const cachePassHigh = new Int32Array(CACHE);
const cacheFull = new Uint8Array(CACHE);
let passedLow = 0; // the passed pawns, one bit for each square
let passedHigh = 0;

function gather(board) {
  for (let side = 0; side < 2; side++) {
    pawnsOn[side].fill(0);
    shade[side].fill(0);
    attacks[side].fill(0);
    count[side].fill(0);
    pawnCount[side] = 0;
    pieceCount[side] = 0;
    pressure[side] = 0;
    units[side] = 0;
  }
  for (let square = 0; square < 64; square++) {
    const piece = board[square];
    if (!piece) continue;
    const side = piece >> 3;
    const type = piece & 7;
    count[side][type] += 1;
    if (type === PAWN) {
      pawnsOn[side][(square & 7) + 1] += 1;
      shade[side][isDark(square) ? 1 : 0] += 1;
      pawnSquares[side][pawnCount[side]++] = square;
      for (const to of PAWN_HITS[side][square]) mark(side, to, BY_PAWN);
    } else if (type !== KING) {
      pieceSquares[side][pieceCount[side]++] = square;
    }
  }
}

function mark(side, square, by) {
  const marks = attacks[side];
  const before = marks[square];
  marks[square] = before === 0 ? by : before | by | TWICE;
}

// The shape of the pawns, which depends on nothing but the pawns.
function structure(board) {
  let score = 0;
  passedLow = 0;
  passedHigh = 0;
  for (let side = 0; side < 2; side++) {
    const sign = side ? -1 : 1;
    const own = (side << 3) | PAWN;
    const enemy = ((side ^ 1) << 3) | PAWN;
    const step = side ? -8 : 8;
    for (let i = 0; i < pawnCount[side]; i++) {
      const square = pawnSquares[side][i];
      const x = square & 7;
      const rank = side ? 7 - (square >> 3) : square >> 3;
      // What is ahead on this file and the two beside it.
      let enemyAhead = false;
      let ownAhead = false;
      let guarded = false; // an enemy pawn on a neighbouring file ahead
      for (let s = square + step; s >= 0 && s < 64; s += step) {
        if (board[s] === enemy) enemyAhead = true;
        if (board[s] === own) ownAhead = true;
        if ((x > 0 && board[s - 1] === enemy) || (x < 7 && board[s + 1] === enemy)) guarded = true;
      }
      if (!enemyAhead && !ownAhead && !guarded) {
        if (square < 32) passedLow |= 1 << square;
        else passedHigh |= 1 << (square - 32);
        score += term(F.passed + rank, sign);
      }
      const beside = (x > 0 && board[square - 1] === own) || (x < 7 && board[square + 1] === own);
      const behind = square - step;
      const supported = behind >= 0 && behind < 64
        && ((x > 0 && board[behind - 1] === own) || (x < 7 && board[behind + 1] === own));
      if (ownAhead) score += term(F.doubled, sign);
      if (!pawnsOn[side][x] && !pawnsOn[side][x + 2]) {
        score += term(F.isolated + (enemyAhead ? 0 : 1), sign);
      } else if (!beside && !supported && !neighbourBehind(board, square, side)) {
        // Left behind: no neighbour can come level, and the square ahead is covered.
        const ahead = square + step;
        const covered = ahead + step;
        if (covered >= 0 && covered < 64
          && ((x > 0 && board[covered - 1] === enemy) || (x < 7 && board[covered + 1] === enemy))) {
          score += term(F.backward + (enemyAhead ? 0 : 1), sign);
        }
      }
      if (beside) score += term(F.beside + rank, sign);
      if (supported) score += term(F.supported + rank, sign);
    }
  }
  return score;
}

// Whether a pawn on a neighbouring file is level with this one or further back.
function neighbourBehind(board, square, side) {
  const own = (side << 3) | PAWN;
  const step = side ? -8 : 8;
  const x = square & 7;
  for (let s = square; s >= 0 && s < 64; s -= step) {
    if ((x > 0 && board[s - 1] === own) || (x < 7 && board[s + 1] === own)) return true;
  }
  return false;
}

// Remembered, since the pawns seldom change.
function pawnStructure(position) {
  if (trace !== null) return structure(position.board);
  const key = position.pawnLo;
  const slot = key & (CACHE - 1);
  if (cacheFull[slot] && cacheKey[slot] === key) {
    passedLow = cachePassLow[slot];
    passedHigh = cachePassHigh[slot];
    return cacheScore[slot];
  }
  const score = structure(position.board);
  cacheKey[slot] = key;
  cacheScore[slot] = score;
  cachePassLow[slot] = passedLow;
  cachePassHigh[slot] = passedHigh;
  cacheFull[slot] = 1;
  return score;
}

// Where each side's pieces can go, and what they do from where they stand.
function pieces(position, side) {
  const { board } = position;
  const enemy = side ^ 1;
  const sign = side ? -1 : 1;
  const forward = side ? -8 : 8;
  const own = (side << 3) | PAWN;
  let score = 0;
  for (let i = 0; i < pieceCount[side]; i++) {
    const square = pieceSquares[side][i];
    const type = board[square] & 7;
    const x = square & 7;
    const rank = side ? 7 - (square >> 3) : square >> 3;
    const by = BY[type];
    let free = 0;
    let hits = 0;
    if (type === KNIGHT) {
      const to = KNIGHT_TO[square];
      for (let j = 0; j < to.length; j++) {
        const s = to[j];
        const there = board[s];
        mark(side, s, by);
        hits += ring[enemy][s];
        if ((!there || there >> 3 !== side) && !(attacks[enemy][s] & BY_PAWN)) free += 1;
      }
    } else {
      const first = type === BISHOP ? 4 : 0;
      const last = type === ROOK ? 4 : 8;
      const rays = RAYS[square];
      for (let d = first; d < last; d++) {
        const ray = rays[d];
        for (let j = 0; j < ray.length; j++) {
          const s = ray[j];
          const there = board[s];
          mark(side, s, by);
          hits += ring[enemy][s];
          if ((!there || there >> 3 !== side) && !(attacks[enemy][s] & BY_PAWN)) free += 1;
          if (there) break;
        }
      }
    }
    if (hits) {
      pressure[side] += 1;
      units[side] += ATTACK_UNITS[type] * hits;
    }
    if (type === KNIGHT) {
      score += term(F.mobilityKnight + free, sign);
      score += term(F.knightPawns + Math.min(8, pawnCount[side]), sign);
    } else if (type === BISHOP) {
      score += term(F.mobilityBishop + Math.min(13, free), sign);
      score += term(F.bishopPawns + Math.min(8, shade[side][isDark(square) ? 1 : 0]), sign);
    } else if (type === ROOK) {
      score += term(F.mobilityRook + Math.min(14, free), sign);
      score += term(F.rookPawns + Math.min(8, pawnCount[side]), sign);
      if (!pawnsOn[side][x + 1]) score += term(pawnsOn[enemy][x + 1] ? F.rookHalfOpen : F.rookOpen, sign);
      const prey = position.king[enemy];
      if (rank === 6 && prey >= 0 && (side ? prey >> 3 === 0 : prey >> 3 === 7)) score += term(F.rookSeventh, sign);
      const home = position.king[side];
      if (rank === 0 && free <= 3 && home >= 0 && (side ? home >> 3 === 7 : home >> 3 === 0)) {
        const k = home & 7;
        if ((k >= 4 && x > k) || (k < 4 && x < k)) score += term(F.rookShut, sign);
      }
    } else {
      score += term(F.mobilityQueen + Math.min(27, free), sign);
    }
    if (type === KNIGHT || type === BISHOP) {
      // A knight or bishop on an outpost.
      if (rank >= 3 && rank <= 5 && attacks[side][square] & BY_PAWN && unreachable(board, square, side)) {
        score += term(type === KNIGHT ? F.outpostKnight : F.outpostBishop, sign);
      }
      const ahead = square + forward;
      if (rank < 6 && ahead >= 0 && ahead < 64 && board[ahead] === own) score += term(F.behindPawn, sign);
      // Shutting in its own unmoved centre pawn.
      if (rank === 2 && (x === 3 || x === 4) && board[square - forward] === own) {
        score += term(F.blockedCentre, sign);
      }
    }
  }
  return score;
}

// No enemy pawn can ever come to chase a piece from this square.
function unreachable(board, square, side) {
  const enemy = ((side ^ 1) << 3) | PAWN;
  const step = side ? -8 : 8;
  const x = square & 7;
  for (let s = square + step; s >= 0 && s < 64; s += step) {
    if (x > 0 && board[s - 1] === enemy) return false;
    if (x < 7 && board[s + 1] === enemy) return false;
  }
  return true;
}

// One piece or pawn of the enemy that is under attack.
function threat(enemy, side, square, type, sign) {
  const by = attacks[side][square];
  if (by === 0) return 0;
  const kind = type - 1;
  let score = 0;
  if (by & BY_PAWN && type !== PAWN) score += term(F.threatByPawn + kind, sign);
  if (by & BY_MINOR) score += term(F.threatByMinor + kind, sign);
  if (by & BY[ROOK]) score += term(F.threatByRook + kind, sign);
  if (by & BY[KING]) score += term(F.threatByKing + (type === PAWN ? 0 : 1), sign);
  if (attacks[enemy][square] === 0) score += term(F.hanging + kind, sign);
  return score;
}

// What `side` threatens.
function threats(board, side) {
  const enemy = side ^ 1;
  const sign = side ? -1 : 1;
  let score = 0;
  for (let i = 0; i < pieceCount[enemy]; i++) {
    const square = pieceSquares[enemy][i];
    score += threat(enemy, side, square, board[square] & 7, sign);
  }
  for (let i = 0; i < pawnCount[enemy]; i++) {
    score += threat(enemy, side, pawnSquares[enemy][i], PAWN, sign);
  }
  const forward = side ? -8 : 8;
  for (let i = 0; i < pawnCount[side]; i++) {
    const ahead = pawnSquares[side][i] + forward;
    if (ahead < 0 || ahead >= 64 || board[ahead] || attacks[enemy][ahead] & BY_PAWN) continue;
    for (const to of PAWN_HITS[side][ahead]) {
      const there = board[to];
      if (there && there >> 3 === enemy && (there & 7) !== PAWN && (there & 7) !== KING) {
        score += term(F.pushThreat, sign);
      }
    }
  }
  return score;
}

// A square from which a check cannot simply be taken.
const open = (side, enemy, square) => attacks[enemy][square] === 0
  || ((attacks[enemy][square] & ~TWICE) === BY[KING] && (attacks[side][square] & TWICE) !== 0);

// Danger to the enemy king from `side`.
function attack(position, side) {
  const { board } = position;
  const enemy = side ^ 1;
  const sign = side ? -1 : 1;
  const target = position.king[enemy];
  if (target < 0) return 0;
  let score = 0;
  if (pressure[side] >= 2 && count[side][QUEEN] + count[side][ROOK] > 0) {
    const table = count[side][QUEEN] ? F.dangerWithQueen : F.dangerWithout;
    score += term(table + Math.min(DANGER_STEPS - 1, units[side]), sign);
  }
  // Safe squares from which a check could come next move.
  checks.fill(0);
  const knights = KNIGHT_TO[target];
  for (let i = 0; i < knights.length; i++) {
    const s = knights[i];
    if (attacks[side][s] & BY[KNIGHT] && !(board[s] && board[s] >> 3 === side) && open(side, enemy, s)) checks[0] += 1;
  }
  const rays = RAYS[target];
  for (let d = 0; d < 8; d++) {
    const ray = rays[d];
    const straight = d < 4;
    for (let i = 0; i < ray.length; i++) {
      const s = ray[i];
      const there = board[s];
      if (there && there >> 3 === side) break;
      const by = attacks[side][s];
      if (by !== 0 && open(side, enemy, s)) {
        if (!straight && by & BY[BISHOP]) checks[1] += 1;
        if (straight && by & BY[ROOK]) checks[2] += 1;
        if (by & BY[QUEEN]) checks[3] += 1;
      }
      if (there) break;
    }
  }
  for (let kind = 0; kind < 4; kind++) {
    if (checks[kind]) score += term(F.safeCheck + kind * 3 + Math.min(3, checks[kind]) - 1, sign);
  }
  return score;
}

// The pawns before and around `side`'s own king.
function shelter(position, side) {
  const king = position.king[side];
  if (king < 0) return 0;
  const enemy = side ^ 1;
  const sign = side ? -1 : 1;
  const home = side ? 7 - (king >> 3) : king >> 3;
  const middle = Math.max(1, Math.min(6, king & 7));
  let score = 0;
  for (let x = middle - 1; x <= middle + 1; x++) {
    // How many ranks ahead the nearest pawn of each side stands, plus one.
    let mine = 8;
    let theirs = 8;
    for (let i = 0; i < pawnCount[side]; i++) {
      const square = pawnSquares[side][i];
      if ((square & 7) !== x) continue;
      const gap = (side ? 7 - (square >> 3) : square >> 3) - home;
      if (gap >= 0 && gap + 1 < mine) mine = gap + 1;
    }
    for (let i = 0; i < pawnCount[enemy]; i++) {
      const square = pawnSquares[enemy][i];
      if ((square & 7) !== x) continue;
      const gap = (side ? 7 - (square >> 3) : square >> 3) - home;
      if (gap >= 0 && gap + 1 < theirs) theirs = gap + 1;
    }
    const edge = Math.min(x, 7 - x);
    const near = mine === 8 ? 0 : Math.min(6, mine);
    score += term(F.shield + edge * 7 + near, sign);
    if (theirs !== 8) {
      const far = Math.min(6, theirs);
      score += mine !== 8 && theirs === mine + 1
        ? term(F.stormBlocked + far, sign)
        : term(F.storm + edge * 7 + far, sign);
    }
  }
  const x = (king & 7) + 1;
  if (!pawnsOn[side][x]) score += term(F.kingFileOpen + (pawnsOn[enemy][x] ? 0 : 1), sign);
  return score;
}

// Passed pawns beyond their rank: the way ahead, the kings and the rooks.
function runner(position, side, square) {
  const { board, king } = position;
  const enemy = side ^ 1;
  const sign = side ? -1 : 1;
  const step = side ? -8 : 8;
  const rank = side ? 7 - (square >> 3) : square >> 3;
  const next = square + step;
  if (next < 0 || next >= 64) return 0;
  let score = 0;
  if (board[next]) score += term(F.passedBlocked + rank, sign);
  else if (!(attacks[enemy][next] && !attacks[side][next]) && !(attacks[enemy][next] & BY_PAWN)) {
    score += term(F.passedSafe + rank, sign);
  }
  let clear = true;
  for (let s = next; s >= 0 && s < 64; s += step) if (board[s]) clear = false;
  if (clear) score += term(F.passedFree + rank, sign);
  if (attacks[side][square] & BY_PAWN) score += term(F.passedGuarded + rank, sign);
  if (rank >= 3 && king[0] >= 0 && king[1] >= 0) {
    const at = (rank - 3) * 8;
    score += term(F.passedOwnKing + at + steps(king[side], next), sign);
    score += term(F.passedEnemyKing + at + steps(king[enemy], next), sign);
  }
  for (let s = square - step; s >= 0 && s < 64; s -= step) {
    const there = board[s];
    if (!there) continue;
    if (there === ((side << 3) | ROOK)) score += term(F.rookBehindOwn, sign);
    else if (there === ((enemy << 3) | ROOK)) score += term(F.rookBehindEnemy, sign);
    break;
  }
  // Nothing but the king left to stop it: can it get there?
  const others = count[enemy][KNIGHT] + count[enemy][BISHOP] + count[enemy][ROOK] + count[enemy][QUEEN];
  if (!others && clear && king[enemy] >= 0) {
    const goal = (side ? 0 : 56) + (square & 7);
    const needed = Math.min(5, 7 - rank);
    if (steps(king[enemy], goal) - (position.side === enemy ? 1 : 0) > needed) {
      score += term(F.unstoppable, sign);
    }
  }
  return score;
}

function passers(position, bits, base) {
  let score = 0;
  while (bits !== 0) {
    const low = bits & -bits;
    const square = base + 31 - Math.clz32(low);
    bits ^= low;
    const piece = position.board[square];
    if ((piece & 7) === PAWN) score += runner(position, piece >> 3, square);
  }
  return score;
}

// Room behind one's own pawns in the middle of the board.
function space(board, side) {
  if (count[side][KNIGHT] + count[side][BISHOP] + count[side][ROOK] + count[side][QUEEN] < 3) return 0;
  const own = (side << 3) | PAWN;
  let room = 0;
  for (let rank = 1; rank <= 3; rank++) {
    for (let x = 2; x <= 5; x++) {
      const square = (side ? 7 - rank : rank) * 8 + x;
      if (board[square] !== own && !(attacks[side ^ 1][square] & BY_PAWN)) room += 1;
    }
  }
  return term(F.space, side ? -room : room);
}

// `traced`, when given, receives how often each term applied, and `found` is
// told whether an endgame rule changed the sum.
export function evaluate(position, traced = null, found = null) {
  const { board, king } = position;
  trace = traced;
  gather(board);
  let score = 0;
  if (trace !== null) {
    for (let square = 0; square < 64; square++) {
      const piece = board[square];
      if (!piece) continue;
      const own = piece >> 3 ? square ^ 56 : square;
      trace[F.squares + ((piece & 7) - 1) * 64 + own] += piece >> 3 ? -1 : 1;
    }
  }
  score += term(F.tempo, position.side ? -1 : 1);
  score += pawnStructure(position);
  const low = passedLow;
  const high = passedHigh;

  for (let side = 0; side < 2; side++) {
    ring[side].fill(0);
    const k = king[side];
    if (k < 0) continue;
    ring[side][k] = 1;
    const around = KING_TO[k];
    for (let i = 0; i < around.length; i++) {
      const s = around[i];
      mark(side, s, BY[KING]);
      ring[side][s] = 1;
      const ahead = s + (side ? -8 : 8);
      if (ahead >= 0 && ahead < 64 && rankGap(s, k) === 1) ring[side][ahead] = 1;
    }
  }
  score += pieces(position, 0);
  score += pieces(position, 1);
  // Only now is it known who attacks what.
  for (let side = 0; side < 2; side++) {
    const sign = side ? -1 : 1;
    score += threats(board, side);
    score += attack(position, side);
    score += shelter(position, side);
    score += space(board, side);
    if (count[side][BISHOP] >= 2) score += term(F.bishopPair, sign);
  }
  score += passers(position, low, 0);
  score += passers(position, high, 32);
  trace = null;

  // What the pieces are worth where they stand is kept up to date by the board.
  const mg = ((score << 16) >> 16) + position.mg;
  const eg = ((score + 0x8000) >> 16) + position.eg;
  const phase = Math.min(24, position.phase);
  const blended = (mg * phase + eg * (24 - phase)) / 24;
  const judged = finish(position, blended);
  if (found !== null) found.scaled = judged !== blended;
  return Math.trunc(position.side ? -judged : judged) || 0;
}

// The endgame rules alone, applied to another judge's score for the side to move.
export function endgame(position, score) {
  if (score === 0) return 0; // level: neither side to help
  gather(position.board);
  const white = position.side ? -score : score;
  const judged = finish(position, white);
  return Math.trunc(position.side ? -judged : judged) || 0;
}

const fromCentre = s => Math.abs((s & 7) - 3.5) + Math.abs((s >> 3) - 3.5);
const MINOR = [0, 0, 320, 330, 500, 950];

// A single bishop and pawns on one edge file draw when the bishop cannot guard
// the corner where they would promote and the lone king gets there.
function wrongBishop(position, strong, power) {
  if (!pawnCount[strong] || power !== MINOR[BISHOP] || count[strong][BISHOP] !== 1) return false;
  const file = pawnSquares[strong][0] & 7;
  if (file !== 0 && file !== 7) return false;
  for (let i = 1; i < pawnCount[strong]; i++) if ((pawnSquares[strong][i] & 7) !== file) return false;
  const corner = (strong ? 0 : 56) + file;
  const prey = position.king[strong ^ 1];
  const bishop = position.board.indexOf((strong << 3) | BISHOP);
  return prey >= 0 && isDark(bishop) !== isDark(corner) && steps(prey, corner) <= 1;
}

// Endgame knowledge: when a lead cannot win, and how to mate a lone king.
function finish(position, score) {
  const strong = score > 0 ? 0 : 1;
  const weak = strong ^ 1;
  const power = side => MINOR[2] * count[side][KNIGHT] + MINOR[3] * count[side][BISHOP]
    + MINOR[4] * count[side][ROOK] + MINOR[5] * count[side][QUEEN];
  const mine = power(strong);
  const theirs = power(weak);
  if (!theirs && !pawnCount[weak] && wrongBishop(position, strong, mine)) return score / 16;
  if (!pawnCount[strong]) {
    // Without pawns a small lead is seldom enough, and two knights never force it.
    if (mine - theirs < 400) return score / 8;
    if (!theirs && !pawnCount[weak] && count[strong][KNIGHT] === 2 && mine === 640) return score / 8;
  }
  // Bishops on opposite colours often hold a draw.
  if (mine === MINOR[3] && theirs === MINOR[3] && count[strong][BISHOP] === 1) {
    const bishops = [];
    for (let s = 0; s < 64; s++) if ((position.board[s] & 7) === BISHOP) bishops.push(isDark(s));
    if (bishops[0] !== bishops[1]) return score * 0.55;
  }
  if (!theirs && !pawnCount[weak] && mine >= 500) {
    const hunter = position.king[strong];
    const prey = position.king[weak];
    if (hunter < 0 || prey < 0) return score;
    const close = (14 - fileGap(hunter, prey) - rankGap(hunter, prey)) * 12;
    let drive = fromCentre(prey) * 28;
    // Bishop and knight can only mate in a corner of the bishop's colour.
    if (!pawnCount[strong] && mine === MINOR[2] + MINOR[3]) {
      let bishop = 0;
      for (let s = 0; s < 64; s++) if (position.board[s] === ((strong << 3) | BISHOP)) bishop = s;
      const corners = isDark(bishop) ? [0, 63] : [7, 56];
      const gap = Math.min(...corners.map(c => fileGap(prey, c) + rankGap(prey, c)));
      drive = (14 - gap) * 32;
    }
    const bonus = 200 + close + drive;
    return score + (strong ? -bonus : bonus);
  }
  return score;
}
