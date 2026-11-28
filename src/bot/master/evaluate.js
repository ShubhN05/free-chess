// How good a position is for the side to move, in hundredths of a pawn. A
// middle game score and an endgame score are blended by how much is left.
import {
  PAWN, KNIGHT, BISHOP, ROOK, QUEEN,
  KNIGHT_TO, KING_TO, RAYS, PAWN_HITS,
} from './position.js';

// Mobility: [middle game, endgame] for each square a piece can go to, counted
// from a usual number of squares.
const MOBILITY_MG = [0, 0, 5, 5, 3, 1];
const MOBILITY_EG = [0, 0, 4, 5, 4, 3];
const USUAL = [0, 0, 4, 6, 7, 13];
const ATTACK_UNITS = [0, 0, 2, 2, 3, 5]; // pressure on the squares round a king
const DANGER = Int16Array.from({ length: 64 }, (_, units) => Math.min(480, Math.round(units * units * 0.9)));

const PASSED_MG = [0, 4, 6, 12, 28, 55, 90, 0]; // by how far the pawn has come
const PASSED_EG = [0, 12, 18, 34, 60, 110, 170, 0];
const TEMPO = 14;

const fileGap = (a, b) => Math.abs((a & 7) - (b & 7));
const rankGap = (a, b) => Math.abs((a >> 3) - (b >> 3));
const steps = (a, b) => Math.max(fileGap(a, b), rankGap(a, b));

// Working space, reused so that judging a position makes no new objects.
const pawnsOn = [new Int8Array(10), new Int8Array(10)]; // pawns per file, from 1
const rearmost = [new Int8Array(10), new Int8Array(10)]; // the least advanced rank
const pawnSquares = [new Int8Array(64), new Int8Array(64)]; // any position set up by hand
const pawnCount = [0, 0];
const pieceSquares = [new Int8Array(64), new Int8Array(64)];
const pieceCount = [0, 0];
const guard = [new Uint8Array(64), new Uint8Array(64)]; // squares each side's pawns attack
const ring = [new Uint8Array(64), new Uint8Array(64)]; // squares round each king
const count = [new Int8Array(7), new Int8Array(7)];

const CACHE = 1 << 14;
const cacheKey = new Int32Array(CACHE);
const cacheMg = new Int16Array(CACHE);
const cacheEg = new Int16Array(CACHE);
const cacheFull = new Uint8Array(CACHE);

function gather(board) {
  for (let side = 0; side < 2; side++) {
    pawnsOn[side].fill(0);
    rearmost[side].fill(7);
    guard[side].fill(0);
    count[side].fill(0);
    pawnCount[side] = 0;
    pieceCount[side] = 0;
  }
  for (let square = 0; square < 64; square++) {
    const piece = board[square];
    if (!piece) continue;
    const side = piece >> 3;
    const type = piece & 7;
    count[side][type] += 1;
    if (type === PAWN) {
      const file = (square & 7) + 1;
      const rank = side ? 7 - (square >> 3) : square >> 3;
      pawnsOn[side][file] += 1;
      if (rank < rearmost[side][file]) rearmost[side][file] = rank;
      pawnSquares[side][pawnCount[side]++] = square;
      for (const to of PAWN_HITS[side][square]) guard[side][to] = 1;
    } else if (type !== 6) {
      pieceSquares[side][pieceCount[side]++] = square;
    }
  }
}

// Whether no enemy pawn can stop or take this pawn on its way.
function isPassed(board, square, side) {
  const enemy = ((side ^ 1) << 3) | PAWN;
  const step = side ? -8 : 8;
  const file = square & 7;
  for (let s = square + step; s >= 0 && s < 64; s += step) {
    if (board[s] === enemy || board[s] === ((side << 3) | PAWN)) return false;
    if (file > 0 && board[s - 1] === enemy) return false;
    if (file < 7 && board[s + 1] === enemy) return false;
  }
  return true;
}

// The shape of the pawns; remembered, since it seldom changes.
function structure(board) {
  let mg = 0;
  let eg = 0;
  for (let side = 0; side < 2; side++) {
    const sign = side ? -1 : 1;
    const own = (side << 3) | PAWN;
    for (let i = 0; i < pawnCount[side]; i++) {
      const square = pawnSquares[side][i];
      const file = (square & 7) + 1;
      const rank = side ? 7 - (square >> 3) : square >> 3;
      const step = side ? -8 : 8;
      const lonely = !pawnsOn[side][file - 1] && !pawnsOn[side][file + 1];
      const beside = ((square & 7) > 0 && board[square - 1] === own)
        || ((square & 7) < 7 && board[square + 1] === own);
      const backed = guard[side][square] === 1;
      if (pawnsOn[side][file] > 1) { mg -= sign * 8; eg -= sign * 16; }
      if (lonely) { mg -= sign * 14; eg -= sign * 12; }
      // Left behind: no neighbour can come level, and the square ahead is covered.
      else if (!beside && !backed && rearmost[side][file - 1] > rank && rearmost[side][file + 1] > rank
        && guard[side ^ 1][square + step]) { mg -= sign * 10; eg -= sign * 8; }
      if (beside || backed) { mg += sign * (4 + rank * 2); eg += sign * (2 + rank * 2); }
    }
  }
  return [mg, eg];
}

function pawnStructure(position) {
  const key = position.pawnLo;
  const slot = key & (CACHE - 1);
  if (cacheFull[slot] && cacheKey[slot] === key) return slot;
  const [mg, eg] = structure(position.board);
  cacheKey[slot] = key;
  cacheMg[slot] = mg;
  cacheEg[slot] = eg;
  cacheFull[slot] = 1;
  return slot;
}

export function evaluate(position) {
  const { board, king } = position;
  gather(board);
  let mg = position.mg;
  let eg = position.eg;
  const slot = pawnStructure(position);
  mg += cacheMg[slot];
  eg += cacheEg[slot];

  for (let side = 0; side < 2; side++) {
    ring[side].fill(0);
    const k = king[side];
    if (k < 0) continue;
    ring[side][k] = 1;
    for (const s of KING_TO[k]) {
      ring[side][s] = 1;
      const ahead = s + (side ? -8 : 8);
      if (ahead >= 0 && ahead < 64 && rankGap(s, k) === 1) ring[side][ahead] = 1;
    }
  }

  for (let side = 0; side < 2; side++) {
    const sign = side ? -1 : 1;
    const enemy = side ^ 1;
    let attackers = 0;
    let units = 0;
    for (let i = 0; i < pieceCount[side]; i++) {
      const square = pieceSquares[side][i];
      const type = board[square] & 7;
      const file = (square & 7) + 1;
      const rank = side ? 7 - (square >> 3) : square >> 3;
      let free = 0;
      let hits = 0;
      if (type === KNIGHT) {
        for (const to of KNIGHT_TO[square]) {
          const there = board[to];
          if (ring[enemy][to]) hits += 1;
          if ((!there || there >> 3 !== side) && !guard[enemy][to]) free += 1;
        }
      } else {
        const first = type === BISHOP ? 4 : 0;
        const last = type === ROOK ? 4 : 8;
        const rays = RAYS[square];
        for (let d = first; d < last; d++) {
          const ray = rays[d];
          for (let j = 0; j < ray.length; j++) {
            const to = ray[j];
            const there = board[to];
            if (ring[enemy][to]) hits += 1;
            if ((!there || there >> 3 !== side) && !guard[enemy][to]) free += 1;
            if (there) break;
          }
        }
      }
      mg += sign * MOBILITY_MG[type] * (free - USUAL[type]);
      eg += sign * MOBILITY_EG[type] * (free - USUAL[type]);
      if (hits) {
        attackers += 1;
        units += ATTACK_UNITS[type] * hits;
      }
      // A piece attacked by an enemy pawn is in trouble.
      if (guard[enemy][square]) { mg -= sign * 30; eg -= sign * 24; }
      if (type === ROOK) {
        if (!pawnsOn[side][file]) {
          const open = !pawnsOn[enemy][file];
          mg += sign * (open ? 30 : 15);
          eg += sign * (open ? 12 : 8);
        }
      }
      // A knight or bishop on an outpost.
      if ((type === KNIGHT || type === BISHOP) && rank >= 3 && rank <= 5 && guard[side][square]
        && unreachable(board, square, side)) {
        const good = type === KNIGHT ? 24 : 12;
        mg += sign * good;
        eg += sign * (good >> 1);
      }
      // A minor piece shutting in its own unmoved centre pawn.
      if (rank === 2 && (file === 4 || file === 5) && rearmost[side][file] === 1 && type !== QUEEN) mg -= sign * 28;
    }
    // Pressure on the enemy king.
    const target = king[enemy];
    if (target >= 0) {
      if (attackers >= 2 && count[side][QUEEN] + count[side][ROOK] > 0) {
        mg += sign * DANGER[Math.min(63, units + (count[side][QUEEN] ? 3 : 0))] * (count[side][QUEEN] ? 1 : 0.5) | 0;
      }
    }
    // The shield in front of our own king.
    const own = king[side];
    if (own >= 0) {
      const file = own & 7;
      const forward = side ? -8 : 8;
      const pawn = (side << 3) | PAWN;
      let shield = 0;
      for (let f = Math.max(0, file - 1); f <= Math.min(7, file + 1); f++) {
        const one = own - file + f + forward;
        if (one >= 0 && one < 64 && board[one] === pawn) shield += 20;
        else if (one + forward >= 0 && one + forward < 64 && board[one + forward] === pawn) shield += 11;
        else shield -= pawnsOn[side][f + 1] ? 10 : 22;
        if (!pawnsOn[side][f + 1] && !pawnsOn[enemy][f + 1]) shield -= 10;
      }
      mg += sign * shield * (count[enemy][QUEEN] ? 1 : 0.4) | 0;
    }
    if (count[side][BISHOP] >= 2) { mg += sign * 32; eg += sign * 50; }

    // Passed pawns, and the race of the kings in the endgame.
    for (let i = 0; i < pawnCount[side]; i++) {
      const square = pawnSquares[side][i];
      if (!isPassed(board, square, side)) continue;
      const rank = side ? 7 - (square >> 3) : square >> 3;
      mg += sign * PASSED_MG[rank];
      let bonus = PASSED_EG[rank];
      const step = side ? -8 : 8;
      const next = square + step;
      if (rank >= 3 && king[0] >= 0 && king[1] >= 0) {
        bonus += (steps(king[enemy], next) * 5 - steps(king[side], next) * 3) * (rank - 2) / 2;
        if (board[next]) bonus -= PASSED_EG[rank] / 3;
      }
      // Nothing but the king left to stop it: can it get there?
      const others = count[enemy][KNIGHT] + count[enemy][BISHOP] + count[enemy][ROOK] + count[enemy][QUEEN];
      if (!others && king[enemy] >= 0) {
        const goal = (side ? 0 : 56) + (square & 7);
        let clear = true;
        for (let s = next; s >= 0 && s < 64; s += step) if (board[s]) clear = false;
        const needed = Math.min(5, 7 - rank);
        if (clear && steps(king[enemy], goal) - (position.side === enemy ? 1 : 0) > needed) bonus += 450;
      }
      eg += sign * bonus | 0;
    }
  }

  const phase = Math.min(24, position.phase);
  let score = (mg * phase + eg * (24 - phase)) / 24;
  score = finish(position, score);
  score = Math.trunc(Math.round((position.side ? -score : score) * 100) / 100);
  return score + TEMPO;
}

// No enemy pawn can ever come to chase a piece from this square.
function unreachable(board, square, side) {
  const enemy = ((side ^ 1) << 3) | PAWN;
  const step = side ? -8 : 8;
  const file = square & 7;
  for (let s = square + step; s >= 0 && s < 64; s += step) {
    if (file > 0 && board[s - 1] === enemy) return false;
    if (file < 7 && board[s + 1] === enemy) return false;
  }
  return true;
}

const isDark = s => ((s & 7) + (s >> 3)) % 2 === 0;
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
