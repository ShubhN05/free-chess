// What a capture wins or loses once both sides have taken back, cheapest piece
// first. Either side may stop taking whenever that is better for it.
import {
  PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, EN_PASSANT,
  KNIGHT_TO, KING_TO, RAYS, PAWN_HITS, fromOf, toOf, flagOf, promotionOf,
} from './position.js';

const WORTH = [0, 100, 325, 335, 500, 975, 20000];
const gain = new Int32Array(34);
const removed = new Int32Array(68); // square and piece, to put back
let count = 0;

function lift(board, square) {
  removed[count++] = square;
  removed[count++] = board[square];
  board[square] = 0;
}

// The square of the cheapest piece of `side` that attacks `square`, or -1.
function cheapest(board, square, side) {
  const mine = side << 3;
  for (const from of PAWN_HITS[side ^ 1][square]) if (board[from] === (mine | PAWN)) return from;
  for (const from of KNIGHT_TO[square]) if (board[from] === (mine | KNIGHT)) return from;
  let bishop = -1;
  let rook = -1;
  let queen = -1;
  const rays = RAYS[square];
  for (let d = 0; d < 8; d++) {
    const ray = rays[d];
    for (let i = 0; i < ray.length; i++) {
      const piece = board[ray[i]];
      if (!piece) continue;
      if (piece === (mine | QUEEN)) queen = ray[i];
      else if (d >= 4 && piece === (mine | BISHOP)) bishop = ray[i];
      else if (d < 4 && piece === (mine | ROOK)) rook = ray[i];
      break;
    }
  }
  if (bishop >= 0) return bishop;
  if (rook >= 0) return rook;
  if (queen >= 0) return queen;
  for (const from of KING_TO[square]) if (board[from] === (mine | KING)) return from;
  return -1;
}

export function see(position, move) {
  const { board } = position;
  const from = fromOf(move);
  const to = toOf(move);
  let side = position.side;
  count = 0;
  let attacker = board[from] & 7;
  gain[0] = WORTH[board[to] & 7];
  if (flagOf(move) === EN_PASSANT) {
    gain[0] = WORTH[PAWN];
    lift(board, to + (side ? 8 : -8));
  }
  if (promotionOf(move)) {
    attacker = promotionOf(move);
    gain[0] += WORTH[attacker] - WORTH[PAWN];
  }
  lift(board, from);
  side ^= 1;
  let depth = 0;
  while (depth < 31) {
    const next = cheapest(board, to, side);
    if (next < 0) break;
    const type = board[next] & 7;
    // A king cannot take a piece that is still protected.
    if (type === KING) {
      lift(board, next);
      const guarded = cheapest(board, to, side ^ 1) >= 0;
      if (guarded) break;
      depth += 1;
      gain[depth] = WORTH[attacker] - gain[depth - 1];
      break;
    }
    depth += 1;
    gain[depth] = WORTH[attacker] - gain[depth - 1];
    attacker = type;
    lift(board, next);
    side ^= 1;
  }
  while (depth > 0) {
    gain[depth - 1] = -Math.max(-gain[depth - 1], gain[depth]);
    depth -= 1;
  }
  while (count > 0) {
    const piece = removed[--count];
    board[removed[--count]] = piece;
  }
  return gain[0];
}
