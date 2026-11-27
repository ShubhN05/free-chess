// Scoring a position, in hundredths of a pawn, for the side to move.
import { fileOf, rankOf } from '../engine/index.js';

export const VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

// 1 at a corner, 7 in the middle.
const centrality = (file, rank) => 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
const PAWN_ADVANCE = [0, 0, 4, 10, 20, 35, 60, 0];

// Where each piece likes to stand, seen from its own side (rank 0 is home).
const PLACE = {
  P: (file, rank) => PAWN_ADVANCE[rank]
    + (file === 3 || file === 4 ? (rank >= 2 ? 12 : -8) : 0),
  N: (file, rank) => centrality(file, rank) * 9 - 36,
  B: (file, rank) => centrality(file, rank) * 5 - 15 - (rank === 0 ? 10 : 0),
  R: (file, rank) => (rank === 6 ? 20 : 0) + (file === 3 || file === 4 ? 6 : 0),
  Q: (file, rank) => centrality(file, rank) * 2 - 6,
};
const sheltered = (file, rank) => (file <= 2 || file >= 6 ? 20 : 0) - rank * 20;
const active = (file, rank) => centrality(file, rank) * 10;

export function evaluate(position) {
  const material = { w: 0, b: 0 };
  const score = { w: 0, b: 0 };
  const pieces = { w: 0, b: 0 }; // material other than pawns
  const kings = {};
  position.board.forEach((piece, square) => {
    if (!piece) return;
    const type = piece.toUpperCase();
    const color = piece === type ? 'w' : 'b';
    if (type === 'K') {
      kings[color] = square;
      return;
    }
    const rank = color === 'w' ? rankOf(square) : 7 - rankOf(square);
    material[color] += VALUES[type];
    if (type !== 'P') pieces[color] += VALUES[type];
    score[color] += PLACE[type](fileOf(square), rank);
  });

  // With few pieces left the king should come out and help.
  const endgame = pieces.w <= 1300 && pieces.b <= 1300;
  for (const color of ['w', 'b']) {
    const square = kings[color];
    if (square === undefined) continue;
    const rank = color === 'w' ? rankOf(square) : 7 - rankOf(square);
    score[color] += (endgame ? active : sheltered)(fileOf(square), rank);
  }
  // Far ahead in an endgame: bring the kings together to finish the game.
  if (endgame && kings.w !== undefined && kings.b !== undefined) {
    const apart = Math.abs(fileOf(kings.w) - fileOf(kings.b))
      + Math.abs(rankOf(kings.w) - rankOf(kings.b));
    if (material.w - material.b >= 400) score.w += (14 - apart) * 5;
    if (material.b - material.w >= 400) score.b += (14 - apart) * 5;
  }

  const white = material.w + score.w - material.b - score.b;
  return position.turn === 'w' ? white : -white || 0;
}
