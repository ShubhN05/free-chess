// Which squares each side attacks.
import { offset } from './squares.js';

export const KNIGHT_STEPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
export const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
export const ALL_DIRECTIONS = [...STRAIGHT, ...DIAGONAL];

export const colorOf = piece => (piece === piece.toUpperCase() ? 'w' : 'b');
export const otherColor = color => (color === 'w' ? 'b' : 'w');
export const pieceOf = (type, color) => (color === 'w' ? type : type.toLowerCase());

export function findKing(board, color) {
  const square = board.indexOf(pieceOf('K', color));
  return square === -1 ? null : square;
}

export function isSquareAttacked(board, square, byColor) {
  const stepHits = (steps, type) => steps.some(([df, dr]) => {
    const from = offset(square, df, dr);
    return from >= 0 && board[from] === pieceOf(type, byColor);
  });
  const lineHits = (directions, type) => directions.some(([df, dr]) => {
    for (let from = offset(square, df, dr); from >= 0; from = offset(from, df, dr)) {
      const piece = board[from];
      if (!piece) continue;
      return piece === pieceOf(type, byColor) || piece === pieceOf('Q', byColor);
    }
    return false;
  });
  // A pawn attacks forwards, so look one rank behind the square.
  const back = byColor === 'w' ? -1 : 1;
  return stepHits([[1, back], [-1, back]], 'P')
    || stepHits(KNIGHT_STEPS, 'N')
    || stepHits(ALL_DIRECTIONS, 'K')
    || lineHits(STRAIGHT, 'R')
    || lineHits(DIAGONAL, 'B');
}
