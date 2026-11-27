// How the pieces move, before checking whether the mover's own king is safe.
import { offset, rankOf, squareIndex } from './squares.js';
import {
  KNIGHT_STEPS, STRAIGHT, DIAGONAL, ALL_DIRECTIONS,
  colorOf, otherColor, pieceOf, isSquareAttacked,
} from './attacks.js';

const PROMOTIONS = ['Q', 'R', 'B', 'N'];
const STEPPERS = { N: KNIGHT_STEPS, K: ALL_DIRECTIONS };
const SLIDERS = { R: STRAIGHT, B: DIAGONAL, Q: ALL_DIRECTIONS };

const makeMove = (from, to, piece, captured = null, flag = 'normal', promotion = null) =>
  ({ from, to, piece, captured, promotion, flag });

function pawnMoves(position, from, piece, moves) {
  const { board, turn, ep } = position;
  const forward = turn === 'w' ? 1 : -1;
  const add = (to, captured, flag) => {
    if (rankOf(to) === (turn === 'w' ? 7 : 0)) {
      for (const type of PROMOTIONS) moves.push(makeMove(from, to, piece, captured, flag, type));
    } else moves.push(makeMove(from, to, piece, captured, flag));
  };
  const one = offset(from, 0, forward);
  if (one >= 0 && !board[one]) {
    add(one, null, 'normal');
    if (rankOf(from) === (turn === 'w' ? 1 : 6)) {
      const two = offset(one, 0, forward);
      if (!board[two]) add(two, null, 'double');
    }
  }
  for (const side of [-1, 1]) {
    const to = offset(from, side, forward);
    if (to < 0) continue;
    if (board[to] && colorOf(board[to]) !== turn) add(to, board[to], 'normal');
    else if (!board[to] && to === ep) {
      const passed = offset(to, 0, -forward);
      if (board[passed] === pieceOf('P', otherColor(turn))) add(to, board[passed], 'enpassant');
    }
  }
}

function castlingMoves(position, from, piece, moves) {
  const { board, turn, castling } = position;
  const rank = turn === 'w' ? '1' : '8';
  if (from !== squareIndex('e' + rank)) return;
  const at = file => squareIndex(file + rank);
  const safe = file => !isSquareAttacked(board, at(file), otherColor(turn));
  const sides = [
    { right: 'K', flag: 'castle-k', rook: 'h', empty: 'fg', path: 'efg', to: 'g' },
    { right: 'Q', flag: 'castle-q', rook: 'a', empty: 'bcd', path: 'edc', to: 'c' },
  ];
  for (const side of sides) {
    if (castling.includes(pieceOf(side.right, turn))
      && board[at(side.rook)] === pieceOf('R', turn)
      && [...side.empty].every(file => !board[at(file)])
      && [...side.path].every(safe)) {
      moves.push(makeMove(from, at(side.to), piece, null, side.flag));
    }
  }
}

function pieceMoves(position, from, piece, moves) {
  const { board, turn } = position;
  const type = piece.toUpperCase();
  if (type === 'P') return pawnMoves(position, from, piece, moves);
  const sliding = type in SLIDERS;
  for (const [df, dr] of sliding ? SLIDERS[type] : STEPPERS[type]) {
    for (let to = offset(from, df, dr); to >= 0; to = offset(to, df, dr)) {
      const target = board[to];
      if (!target || colorOf(target) !== turn) moves.push(makeMove(from, to, piece, target));
      if (target || !sliding) break;
    }
  }
  if (type === 'K') castlingMoves(position, from, piece, moves);
}

export function pseudoMoves(position, from) {
  const moves = [];
  const squares = from === undefined ? position.board.keys() : [from];
  for (const square of squares) {
    const piece = position.board[square];
    if (piece && colorOf(piece) === position.turn) pieceMoves(position, square, piece, moves);
  }
  return moves;
}
