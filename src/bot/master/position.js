// The Master level's own board: numbers in typed arrays, moves made and taken
// back in place, so the search can look at far more positions. It follows the
// same rules as the rules engine, and the tests compare the two.
import { PIECE_MG, PIECE_EG, PHASE } from './tables.js';
import { Z_PIECE, Z_SIDE, Z_CASTLE, Z_EP } from './zobrist.js';

// Piece numbers: 1..6 are P N B R Q K; black pieces have 8 added.
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

const LETTERS = ' PNBRQK';
const FILES = 'abcdefgh';

// A move is one number: from, to, kind and the piece a pawn becomes.
export const DOUBLE = 1;
export const EN_PASSANT = 2;
export const CASTLE = 3;
export const fromOf = move => move & 63;
export const toOf = move => (move >> 6) & 63;
export const flagOf = move => (move >> 12) & 7;
export const promotionOf = move => move >> 15;
const encode = (from, to, flag = 0, promotion = 0) => from | (to << 6) | (flag << 12) | (promotion << 15);

const squareText = s => FILES[s & 7] + ((s >> 3) + 1);
export const toUci = move => squareText(fromOf(move)) + squareText(toOf(move))
  + (promotionOf(move) ? LETTERS[promotionOf(move)].toLowerCase() : '');

// ---- squares reachable from each square ------------------------------------
const at = (file, rank) => (file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : -1);
const targets = steps => Array.from({ length: 64 }, (_, s) => Int8Array.from(steps
  .map(([df, dr]) => at((s & 7) + df, (s >> 3) + dr)).filter(to => to >= 0)));
export const KNIGHT_TO = targets([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
export const KING_TO = targets([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
// Directions 0..3 are straight, 4..7 slanting.
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const RAYS = Array.from({ length: 64 }, (_, s) => DIRECTIONS.map(([df, dr]) => {
  const ray = [];
  for (let i = 1; at((s & 7) + df * i, (s >> 3) + dr * i) >= 0; i++) ray.push(at((s & 7) + df * i, (s >> 3) + dr * i));
  return Int8Array.from(ray);
}));
// Whether two squares share a rank, a file or a slanting line.
const ALIGNED = Uint8Array.from({ length: 4096 }, (_, i) => {
  const across = Math.abs((i & 7) - ((i >> 6) & 7));
  const up = Math.abs(((i >> 3) & 7) - (i >> 9));
  return across === 0 || up === 0 || across === up ? 1 : 0;
});
// The squares a pawn of each colour attacks.
export const PAWN_HITS = [targets([[-1, 1], [1, 1]]), targets([[-1, -1], [1, -1]])];
const FIRST_DIR = [0, 0, 0, 4, 0, 0, 0];
const LAST_DIR = [0, 0, 0, 8, 4, 8, 0];

// Castling rights: 1 white short, 2 white long, 4 black short, 8 black long.
const RIGHTS = new Uint8Array(64).fill(15);
RIGHTS[0] = 13; RIGHTS[4] = 12; RIGHTS[7] = 14;
RIGHTS[56] = 7; RIGHTS[60] = 3; RIGHTS[63] = 11;

const HISTORY = 1536; // far more than any game plus the deepest search
// Room for one position's moves. A game never needs 100; a board filled by hand
// with queens needs several hundred.
export const MOVES = 1024;

export class Position {
  constructor() {
    this.board = new Uint8Array(64);
    this.king = [-1, -1];
    this.side = 0;
    this.castling = 0;
    this.ep = -1;
    this.halfmove = 0;
    this.lo = 0;
    this.hi = 0;
    this.pawnLo = 0;
    this.mg = 0; // material and piece squares, seen by White
    this.eg = 0;
    this.phase = 0;
    this.ply = 0; // moves that can be taken back
    this.undo = new Int32Array(HISTORY * 12);
    this.keys = new Int32Array(HISTORY * 2); // earlier positions, for repetition
    // Whether the side to move is in check, once asked: 0 no, 1 yes, -1 unasked.
    this.checks = new Int8Array(HISTORY + 1).fill(-1);
    // What each move changed, for a judge that keeps up move by move: up to
    // eight entries of (piece * 64 + square) * 2, plus 1 for a piece put down.
    this.changes = new Int16Array((HISTORY + 1) * 8);
    this.changed = new Uint8Array(HISTORY + 1);
  }

  toggle(piece, square) {
    const index = piece * 64 + square;
    this.lo ^= Z_PIECE[index * 2];
    this.hi ^= Z_PIECE[index * 2 + 1];
    if ((piece & 7) === PAWN) this.pawnLo ^= Z_PIECE[index * 2];
  }

  place(piece, square) {
    this.board[square] = piece;
    this.toggle(piece, square);
    const index = piece * 64 + square;
    this.mg += PIECE_MG[index];
    this.eg += PIECE_EG[index];
    this.phase += PHASE[piece];
    if ((piece & 7) === KING) this.king[piece >> 3] = square;
    if (this.ply > 0) this.note(index * 2 + 1);
  }

  note(entry) {
    this.changes[this.ply * 8 + this.changed[this.ply]++] = entry;
  }

  remove(square) {
    const piece = this.board[square];
    this.board[square] = 0;
    this.toggle(piece, square);
    const index = piece * 64 + square;
    this.mg -= PIECE_MG[index];
    this.eg -= PIECE_EG[index];
    this.phase -= PHASE[piece];
    if (this.ply > 0) this.note(index * 2);
    return piece;
  }

  hashRights() {
    this.lo ^= Z_CASTLE[this.castling * 2];
    this.hi ^= Z_CASTLE[this.castling * 2 + 1];
  }

  hashEp() {
    if (this.ep < 0) return;
    this.lo ^= Z_EP[(this.ep & 7) * 2];
    this.hi ^= Z_EP[(this.ep & 7) * 2 + 1];
  }

  hashSide() {
    this.lo ^= Z_SIDE[0];
    this.hi ^= Z_SIDE[1];
  }

  // Whether `square` is attacked by the colour `by`.
  attacked(square, by) {
    if (square < 0) return false; // no king: a position set up by hand
    const { board } = this;
    const mine = by << 3;
    // A pawn attacks this square if a pawn of the other colour here would reach it.
    for (const from of PAWN_HITS[by ^ 1][square]) if (board[from] === (mine | PAWN)) return true;
    for (const from of KNIGHT_TO[square]) if (board[from] === (mine | KNIGHT)) return true;
    for (const from of KING_TO[square]) if (board[from] === (mine | KING)) return true;
    const rays = RAYS[square];
    for (let d = 0; d < 8; d++) {
      const ray = rays[d];
      for (let i = 0; i < ray.length; i++) {
        const piece = board[ray[i]];
        if (!piece) continue;
        if (piece === (mine | QUEEN) || piece === (mine | (d < 4 ? ROOK : BISHOP))) return true;
        break;
      }
    }
    return false;
  }

  inCheck() {
    const known = this.checks[this.ply];
    if (known >= 0) return known === 1;
    const square = this.king[this.side];
    const check = square >= 0 && this.attacked(square, this.side ^ 1);
    this.checks[this.ply] = check ? 1 : 0;
    return check;
  }

  // Writes the moves that follow how pieces move into `list`, from `start`.
  // `noisy` gives only captures and queen promotions. Returns the new end.
  generate(list, start, noisy = false) {
    const { board, side } = this;
    let end = start;
    for (let from = 0; from < 64; from++) {
      const piece = board[from];
      if (!piece || piece >> 3 !== side) continue;
      const type = piece & 7;
      if (type === PAWN) {
        end = this.pawnMoves(from, list, end, noisy);
      } else if (type === KNIGHT || type === KING) {
        for (const to of type === KNIGHT ? KNIGHT_TO[from] : KING_TO[from]) {
          const there = board[to];
          if (there ? there >> 3 !== side : !noisy) list[end++] = encode(from, to);
        }
        if (type === KING && !noisy) end = this.castles(from, list, end);
      } else {
        const rays = RAYS[from];
        for (let d = FIRST_DIR[type]; d < LAST_DIR[type]; d++) {
          const ray = rays[d];
          for (let i = 0; i < ray.length; i++) {
            const to = ray[i];
            const there = board[to];
            if (there) {
              if (there >> 3 !== side) list[end++] = encode(from, to);
              break;
            }
            if (!noisy) list[end++] = encode(from, to);
          }
        }
      }
    }
    return end;
  }

  pawnMoves(from, list, start, noisy) {
    const { board, side } = this;
    let end = start;
    const step = side ? -8 : 8;
    const last = side ? 0 : 7;
    const one = from + step;
    const promotes = (one >> 3) === last;
    const add = (to, flag) => {
      if (!promotes) list[end++] = encode(from, to, flag);
      else if (noisy) list[end++] = encode(from, to, 0, QUEEN);
      else for (let type = QUEEN; type >= KNIGHT; type--) list[end++] = encode(from, to, 0, type);
    };
    if (one >= 0 && one < 64 && !board[one]) {
      if (!noisy || promotes) add(one, 0);
      if (!noisy && (from >> 3) === (side ? 6 : 1) && !board[one + step]) add(one + step, DOUBLE);
    }
    for (const to of PAWN_HITS[side][from]) {
      const there = board[to];
      if (there) {
        if (there >> 3 !== side) add(to, 0);
      } else if (to === this.ep) add(to, EN_PASSANT);
    }
    return end;
  }

  castles(from, list, start) {
    const { board, side, castling } = this;
    const home = side ? 56 : 0;
    if (from !== home + 4) return start;
    let end = start;
    const enemy = side ^ 1;
    const rook = (side << 3) | ROOK;
    const short = side ? 4 : 1;
    if (castling & short && board[home + 7] === rook && !board[home + 5] && !board[home + 6]
      && !this.attacked(from, enemy) && !this.attacked(home + 5, enemy) && !this.attacked(home + 6, enemy)) {
      list[end++] = encode(from, home + 6, CASTLE);
    }
    if (castling & (short << 1) && board[home] === rook && !board[home + 1] && !board[home + 2] && !board[home + 3]
      && !this.attacked(from, enemy) && !this.attacked(home + 3, enemy) && !this.attacked(home + 2, enemy)) {
      list[end++] = encode(from, home + 2, CASTLE);
    }
    return end;
  }

  save(move, captured) {
    const u = this.undo;
    const i = this.ply * 12;
    u[i] = move; u[i + 1] = captured; u[i + 2] = this.castling; u[i + 3] = this.ep;
    u[i + 4] = this.halfmove; u[i + 5] = this.lo; u[i + 6] = this.hi; u[i + 7] = this.pawnLo;
    u[i + 8] = this.mg; u[i + 9] = this.eg; u[i + 10] = this.phase;
    this.keys[this.ply * 2] = this.lo;
    this.keys[this.ply * 2 + 1] = this.hi;
    this.ply += 1;
    this.checks[this.ply] = -1;
    this.changed[this.ply] = 0;
  }

  // Makes the move. Returns false, changing nothing, if it leaves the king in check.
  make(move) {
    const from = fromOf(move);
    const to = toOf(move);
    const flag = flagOf(move);
    const side = this.side;
    const victim = flag === EN_PASSANT ? to + (side ? 8 : -8) : to;
    // Out of check, only the king, an en passant capture or a piece leaving a
    // line to its king can expose it.
    const king = this.king[side];
    const risky = this.checks[this.ply] !== 0 || from === king || flag === EN_PASSANT
      || (king >= 0 && ALIGNED[king * 64 + from] === 1);
    this.save(move, this.board[victim]);
    this.hashEp();
    this.hashRights();
    this.ep = -1;
    this.halfmove += 1;
    if (this.board[victim]) {
      this.remove(victim);
      this.halfmove = 0;
    }
    const piece = this.remove(from);
    const promotion = promotionOf(move);
    this.place(promotion ? (side << 3) | promotion : piece, to);
    if ((piece & 7) === PAWN) this.halfmove = 0;
    if (flag === CASTLE) {
      const short = to > from;
      const rook = this.remove(short ? to + 1 : to - 2);
      this.place(rook, short ? to - 1 : to + 1);
    }
    this.castling &= RIGHTS[from] & RIGHTS[to];
    this.hashRights();
    this.side = side ^ 1;
    this.hashSide();
    if (risky && this.attacked(this.king[side], this.side)) {
      this.unmake();
      return false;
    }
    if (flag === DOUBLE) this.openEnPassant((from + to) >> 1);
    return true;
  }

  // The en passant square is only noted when a pawn really can capture there, so
  // that two positions count as the same exactly when the rules say so.
  openEnPassant(square) {
    const side = this.side;
    const pawn = (side << 3) | PAWN;
    const victim = square + (side ? 8 : -8);
    for (const from of PAWN_HITS[side ^ 1][square]) {
      if (this.board[from] !== pawn) continue;
      const taken = this.board[victim];
      this.board[from] = 0;
      this.board[victim] = 0;
      this.board[square] = pawn;
      const safe = !this.attacked(this.king[side], side ^ 1);
      this.board[square] = 0;
      this.board[victim] = taken;
      this.board[from] = pawn;
      if (safe) {
        this.ep = square;
        this.hashEp();
        return;
      }
    }
  }

  unmake() {
    this.ply -= 1;
    const u = this.undo;
    const i = this.ply * 12;
    const move = u[i];
    const from = fromOf(move);
    const to = toOf(move);
    const flag = flagOf(move);
    this.side ^= 1;
    const side = this.side;
    let piece = this.board[to];
    if (promotionOf(move)) piece = (side << 3) | PAWN;
    this.board[to] = 0;
    this.board[from] = piece;
    if ((piece & 7) === KING) this.king[side] = from;
    if (u[i + 1]) this.board[flag === EN_PASSANT ? to + (side ? 8 : -8) : to] = u[i + 1];
    if (flag === CASTLE) {
      const short = to > from;
      const here = short ? to - 1 : to + 1;
      this.board[short ? to + 1 : to - 2] = this.board[here];
      this.board[here] = 0;
    }
    this.castling = u[i + 2]; this.ep = u[i + 3]; this.halfmove = u[i + 4];
    this.lo = u[i + 5]; this.hi = u[i + 6]; this.pawnLo = u[i + 7];
    this.mg = u[i + 8]; this.eg = u[i + 9]; this.phase = u[i + 10];
  }

  // "What if I did nothing?" Used by the search only.
  makeNull() {
    this.save(0, 0);
    this.hashEp();
    this.ep = -1;
    this.halfmove = 0;
    this.side ^= 1;
    this.hashSide();
  }

  unmakeNull() {
    this.ply -= 1;
    const u = this.undo;
    const i = this.ply * 12;
    this.side ^= 1;
    this.ep = u[i + 3]; this.halfmove = u[i + 4];
    this.lo = u[i + 5]; this.hi = u[i + 6];
  }

  // The legal moves, as a list. For tests and for the start of a search.
  legal(noisy = false) {
    const list = new Int32Array(MOVES);
    const end = this.generate(list, 0, noisy);
    const moves = [];
    for (let i = 0; i < end; i++) {
      if (this.make(list[i])) {
        this.unmake();
        moves.push(list[i]);
      }
    }
    return moves;
  }
}

// A fast board showing the same position as the rules engine's.
export function fromEngine({ board, turn, castling, ep, halfmove }) {
  const position = new Position();
  board.forEach((letter, square) => {
    if (!letter) return;
    const type = LETTERS.indexOf(letter.toUpperCase());
    position.place(letter === letter.toUpperCase() ? type : type | 8, square);
  });
  for (const letter of castling) position.castling |= 1 << 'KQkq'.indexOf(letter);
  position.hashRights();
  if (turn === 'b') {
    position.side = 1;
    position.hashSide();
  }
  position.halfmove = halfmove;
  if (ep !== null) position.openEnPassant(ep);
  return position;
}

const stacks = Array.from({ length: 12 }, () => new Int32Array(MOVES));

// How many move sequences of this length there are.
export function perft(position, depth) {
  const list = stacks[depth];
  const end = position.generate(list, 0);
  let total = 0;
  for (let i = 0; i < end; i++) {
    if (!position.make(list[i])) continue;
    total += depth > 1 ? perft(position, depth - 1) : 1;
    position.unmake();
  }
  return total;
}
