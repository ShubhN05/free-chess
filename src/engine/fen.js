// Reading and writing positions as FEN text.
import { squareIndex, squareName, rankOf, offset } from './squares.js';
import { findKing, isSquareAttacked, otherColor, pieceOf } from './attacks.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Castling letter -> the home squares its king and rook must stand on.
const CASTLING_HOMES = {
  K: ['e1', 'K', 'h1', 'R'],
  Q: ['e1', 'K', 'a1', 'R'],
  k: ['e8', 'k', 'h8', 'r'],
  q: ['e8', 'k', 'a8', 'r'],
};

function fail(reason) {
  throw new Error('Bad position text: ' + reason);
}

function parseBoard(text) {
  const rows = text.split('/');
  if (rows.length !== 8) fail('needs 8 rows');
  const board = Array(64).fill(null);
  rows.forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    let lastWasNumber = false;
    for (const char of row) {
      if (/[1-8]/.test(char)) {
        if (lastWasNumber) fail('two numbers together');
        file += Number(char);
        lastWasNumber = true;
      } else if (/[pnbrqk]/i.test(char)) {
        if (file > 7) fail('row too long');
        board[rank * 8 + file] = char;
        file += 1;
        lastWasNumber = false;
      } else fail('unknown letter ' + char);
    }
    if (file !== 8) fail('row must have 8 squares');
  });
  for (const king of ['K', 'k']) {
    if (board.filter(p => p === king).length > 1) fail('two kings of one colour');
  }
  if (board.some((p, s) => (p === 'P' || p === 'p') && (rankOf(s) === 0 || rankOf(s) === 7))) {
    fail('pawn on the first or last rank');
  }
  return board;
}

// The en passant square must really lie behind a pawn that has just moved two.
function checkEnPassant(board, turn, ep) {
  const mover = otherColor(turn);
  const forward = mover === 'w' ? 1 : -1;
  if (rankOf(ep) !== (mover === 'w' ? 2 : 5)
    || board[offset(ep, 0, forward)] !== pieceOf('P', mover)
    || board[ep] || board[offset(ep, 0, -forward)]) {
    fail('impossible en passant square');
  }
}

// If the side that just moved were still in check, its king could be captured.
function checkKings(board, turn) {
  const waiting = findKing(board, otherColor(turn));
  if (waiting !== null && findKing(board, turn) !== null
    && isSquareAttacked(board, waiting, turn)) {
    fail('the side that is not to move is in check');
  }
}

export function parseFen(fen) {
  if (typeof fen !== 'string') fail('not text');
  const fields = fen.trim().split(/\s+/);
  if (fields.length !== 4 && fields.length !== 6) fail('needs 4 or 6 parts');
  const [rows, turn, castlingText, epText, halfmoveText = '0', fullmoveText = '1'] = fields;
  const board = parseBoard(rows);
  if (turn !== 'w' && turn !== 'b') fail('turn must be w or b');
  if (!/^(-|K?Q?k?q?)$/.test(castlingText)) fail('castling letters');
  if (epText !== '-' && !/^[a-h][36]$/.test(epText)) fail('en passant square');
  if (!/^\d+$/.test(halfmoveText) || !/^[1-9]\d*$/.test(fullmoveText)) fail('move counters');
  const ep = epText === '-' ? null : squareIndex(epText);
  if (ep !== null) checkEnPassant(board, turn, ep);
  checkKings(board, turn);
  const castling = [...'KQkq']
    .filter(letter => {
      const [kingSquare, king, rookSquare, rook] = CASTLING_HOMES[letter];
      return castlingText.includes(letter)
        && board[squareIndex(kingSquare)] === king
        && board[squareIndex(rookSquare)] === rook;
    })
    .join('');
  return {
    board,
    turn,
    castling,
    ep,
    halfmove: Number(halfmoveText),
    fullmove: Number(fullmoveText),
  };
}

export function toFen(position) {
  const rows = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = '';
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const piece = position.board[rank * 8 + file];
      if (!piece) { empty += 1; continue; }
      row += (empty || '') + piece;
      empty = 0;
    }
    rows.push(row + (empty || ''));
  }
  const ep = position.ep === null ? '-' : squareName(position.ep);
  return [rows.join('/'), position.turn, position.castling || '-', ep,
    position.halfmove, position.fullmove].join(' ');
}
