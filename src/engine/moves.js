// Applying moves and keeping only the legal ones.
import { fileOf, offset, squareIndex } from './squares.js';
import { findKing, isSquareAttacked, otherColor, pieceOf } from './attacks.js';
import { pseudoMoves } from './pseudo.js';

// A king or rook leaving (or being captured on) its home square ends these rights.
const RIGHTS_LOST = new Map(Object.entries({
  a1: 'Q', e1: 'KQ', h1: 'K', a8: 'q', e8: 'kq', h8: 'k',
}).map(([name, rights]) => [squareIndex(name), rights]));

const ROOK_FILES = { 'castle-k': [7, 5], 'castle-q': [0, 3] };

export function applyMove(position, move) {
  const { from, to, piece, captured, promotion, flag } = move;
  const { turn } = position;
  const board = position.board.slice();
  board[from] = null;
  board[to] = promotion ? pieceOf(promotion, turn) : piece;
  const forward = turn === 'w' ? 1 : -1;
  if (flag === 'enpassant') board[offset(to, 0, -forward)] = null;
  if (flag in ROOK_FILES) {
    const [rookFrom, rookTo] = ROOK_FILES[flag].map(file => from - fileOf(from) + file);
    board[rookTo] = board[rookFrom];
    board[rookFrom] = null;
  }
  const lost = (RIGHTS_LOST.get(from) ?? '') + (RIGHTS_LOST.get(to) ?? '');
  const resets = piece.toUpperCase() === 'P' || captured !== null;
  return {
    board,
    turn: otherColor(turn),
    castling: [...position.castling].filter(right => !lost.includes(right)).join(''),
    ep: flag === 'double' ? offset(from, 0, forward) : null,
    halfmove: resets ? 0 : position.halfmove + 1,
    fullmove: position.fullmove + (turn === 'b' ? 1 : 0),
  };
}

function kingAttacked(board, color) {
  const king = findKing(board, color);
  return king !== null && isSquareAttacked(board, king, otherColor(color));
}

export function inCheck(position) {
  return kingAttacked(position.board, position.turn);
}

export function legalMoves(position, from) {
  return pseudoMoves(position, from)
    .filter(move => !kingAttacked(applyMove(position, move).board, position.turn));
}
