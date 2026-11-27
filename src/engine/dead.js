// Positions where checkmate is impossible.
import { fileOf, rankOf, offset } from './squares.js';
import {
  ALL_DIRECTIONS, colorOf, otherColor, pieceOf, findKing, isSquareAttacked,
} from './attacks.js';
import { legalMoves } from './moves.js';

const isDarkSquare = square => (fileOf(square) + rankOf(square)) % 2 === 0;

// Every piece except the kings, as { square, type, color }.
const material = board => board.flatMap((piece, square) =>
  piece && piece.toUpperCase() !== 'K'
    ? [{ square, type: piece.toUpperCase(), color: colorOf(piece) }]
    : []);

const onOneColour = bishops => new Set(bishops.map(b => isDarkSquare(b.square))).size <= 1;

// Can this side's king ever walk to an enemy pawn and take it?
// Only used when no pawn can move, so pawn attacks never change.
function kingCanTakePawn(board, color) {
  const enemy = otherColor(color);
  const enemyPawn = pieceOf('P', enemy);
  const pawnsOnly = board.map(p => (p && p.toUpperCase() === 'P' ? p : null));
  const defended = square => isSquareAttacked(pawnsOnly, square, enemy);
  const start = findKing(board, color);
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const from = queue.pop();
    for (const [df, dr] of ALL_DIRECTIONS) {
      const to = offset(from, df, dr);
      if (to < 0 || seen.has(to)) continue;
      if (pawnsOnly[to]) {
        if (pawnsOnly[to] === enemyPawn && !defended(to)) return true;
      } else if (!defended(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return false;
}

function isBlockedPawnWall(position, pawns) {
  const { board } = position;
  for (const { square, color } of pawns) {
    const forward = color === 'w' ? 1 : -1;
    const ahead = board[offset(square, 0, forward)];
    if (!ahead || ahead.toUpperCase() !== 'P') return false;
    const canCapture = [-1, 1].some(side => {
      const to = offset(square, side, forward);
      return to >= 0 && board[to] === pieceOf('P', otherColor(color));
    });
    if (canCapture) return false;
  }
  if (legalMoves(position).some(move => move.flag === 'enpassant')) return false;
  return !kingCanTakePawn(board, 'w') && !kingCanTakePawn(board, 'b');
}

export function isDeadPosition(position) {
  const { board } = position;
  if (findKing(board, 'w') === null || findKing(board, 'b') === null) return false;
  const others = material(board);
  if (others.length === 0) return true;
  if (others.length === 1 && 'NB'.includes(others[0].type)) return true;
  if (others.every(p => p.type === 'B')) return onOneColour(others);
  if (others.every(p => p.type === 'P')) return isBlockedPawnWall(position, others);
  return false;
}

// Could this side checkmate by any series of legal moves? Decides resignations.
export function canPossiblyMate(position, color) {
  const all = material(position.board);
  const own = all.filter(p => p.color === color);
  const theirs = all.filter(p => p.color !== color);
  if (own.some(p => 'PRQ'.includes(p.type))) return true;
  if (own.length === 0) return false;
  const knights = own.filter(p => p.type === 'N').length;
  if (knights === 1 && own.length === 1) return theirs.some(p => p.type !== 'Q');
  if (knights === 0) {
    // Bishops only: a mate needs a pawn or knight, or bishops on both colours.
    const bishops = all.filter(p => p.type === 'B');
    return !onOneColour(bishops) || all.some(p => 'PN'.includes(p.type));
  }
  return true;
}
