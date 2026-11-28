// "Is this square attacked?", the question the search asks most, answered quickly
// from lists worked out once.
import { fileOf, rankOf } from '../engine/index.js';

const SQUARES = Array.from({ length: 64 }, (_, i) => i);
const at = (square, df, dr) => {
  const file = fileOf(square) + df;
  const rank = rankOf(square) + dr;
  return file < 0 || file > 7 || rank < 0 || rank > 7 ? -1 : rank * 8 + file;
};
const reach = steps => SQUARES.map(s => steps.map(([f, r]) => at(s, f, r)).filter(t => t >= 0));
const rays = directions => SQUARES.map(s => directions.map(([f, r]) => {
  const ray = [];
  for (let t = at(s, f, r); t >= 0; t = at(t, f, r)) ray.push(t);
  return ray;
}).filter(ray => ray.length));

const KNIGHT = reach([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
const KING = reach([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
const STRAIGHT = rays([[1, 0], [-1, 0], [0, 1], [0, -1]]);
const SLANT = rays([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
// Where a pawn of that colour stands when it attacks the square.
const WHITE_PAWN = reach([[1, -1], [-1, -1]]);
const BLACK_PAWN = reach([[1, 1], [-1, 1]]);

const SIDES = {
  w: { pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K', pawns: WHITE_PAWN },
  b: { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k', pawns: BLACK_PAWN },
};

function holds(board, squares, piece) {
  for (let i = 0; i < squares.length; i++) if (board[squares[i]] === piece) return true;
  return false;
}

// Whether the first piece along any of the lines is `one` or `two`.
function sees(board, lines, one, two) {
  for (let i = 0; i < lines.length; i++) {
    const ray = lines[i];
    for (let j = 0; j < ray.length; j++) {
      const piece = board[ray[j]];
      if (!piece) continue;
      if (piece === one || piece === two) return true;
      break;
    }
  }
  return false;
}

export function attacked(board, square, byColor) {
  const side = SIDES[byColor];
  return holds(board, side.pawns[square], side.pawn)
    || holds(board, KNIGHT[square], side.knight)
    || holds(board, KING[square], side.king)
    || sees(board, STRAIGHT[square], side.rook, side.queen)
    || sees(board, SLANT[square], side.bishop, side.queen);
}
