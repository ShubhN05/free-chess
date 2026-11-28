// Scoring a position, in hundredths of a pawn, for the side to move.
import { pawnScore } from './pawns.js';
import { mopUp, hardToWin } from './endgame.js';

export const VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const WEIGHT = { N: 1, B: 1, R: 2, Q: 4 }; // how much each piece keeps the game a middlegame
const FULL = 24;

// 1 at a corner, 7 in the middle.
const centrality = (file, rank) => 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
const PAWN_ADVANCE = [0, 0, 4, 10, 20, 35, 60, 0];
const centrePawn = (file, rank) => (file === 3 || file === 4 ? (rank >= 2 ? 12 : -8) : 0);
const SHUT_IN = 45; // a piece standing in front of its own unmoved centre pawn

// Where each piece likes to stand, seen from its own side (rank 0 is home).
const PLACE = {
  N: (file, rank) => centrality(file, rank) * 9 - 36,
  B: (file, rank) => centrality(file, rank) * 5 - 15 - (rank === 0 ? 10 : 0),
  R: (file, rank) => (rank === 6 ? 20 : 0) + (file === 3 || file === 4 ? 6 : 0),
  Q: (file, rank) => centrality(file, rank) * 2 - 6,
};
// The king hides while the board is full and comes out as it empties.
const sheltered = (file, rank) => (file <= 2 || file >= 6 ? 20 : 0) - rank * 20;
const active = (file, rank) => centrality(file, rank) * 10;

const newSide = color => ({
  color,
  material: 0,
  pieces: 0, // material other than pawns
  count: { N: 0, B: 0, R: 0, Q: 0 },
  pawns: [],
  pawnsOnFile: [0, 0, 0, 0, 0, 0, 0, 0],
  others: [],
  bishop: null,
  king: null,
});

function readBoard(board) {
  const sides = { w: newSide('w'), b: newSide('b') };
  for (let square = 0; square < 64; square++) {
    const piece = board[square];
    if (!piece) continue;
    const type = piece.toUpperCase();
    const side = sides[piece === type ? 'w' : 'b'];
    if (type === 'K') {
      side.king = square;
      continue;
    }
    const file = square % 8;
    const rank = side.color === 'w' ? square >> 3 : 7 - (square >> 3);
    side.material += VALUES[type];
    if (type === 'P') {
      side.pawns.push({ square, file, rank });
      side.pawnsOnFile[file] += 1;
    } else {
      side.pieces += VALUES[type];
      side.count[type] += 1;
      if (type === 'B') side.bishop = square;
      side.others.push({ type, file, rank });
    }
  }
  return sides;
}

// Pawns in front of the king keep it safe; open files beside it do not.
function shelter(side, board) {
  const file = side.king % 8;
  const forward = side.color === 'w' ? 8 : -8;
  const pawn = side.color === 'w' ? 'P' : 'p';
  let score = 0;
  for (let f = Math.max(0, file - 1); f <= Math.min(7, file + 1); f++) {
    const near = side.king - file + f + forward;
    if (board[near] === pawn) score += 18;
    else if (board[near + forward] === pawn) score += 10;
    else score -= 22;
  }
  return score;
}

function sideScore(mine, theirs, board, ending, theirTurn) {
  let score = mine.material + pawnScore(mine, theirs, board, ending, theirTurn);
  for (const { file, rank } of mine.pawns) {
    score += PAWN_ADVANCE[rank] * (0.5 + ending) + centrePawn(file, rank) * (1 - ending);
  }
  for (const { type, file, rank } of mine.others) {
    score += PLACE[type](file, rank);
    // It keeps that pawn, and often a bishop behind it, from coming out.
    if (rank === 2 && (file === 3 || file === 4)
      && mine.pawns.some(pawn => pawn.file === file && pawn.rank === 1)) {
      score -= SHUT_IN * (1 - ending);
    }
    // A rook is happiest where no pawn is in its way.
    if (type === 'R' && !mine.pawnsOnFile[file]) score += theirs.pawnsOnFile[file] ? 12 : 25;
  }
  if (mine.count.B >= 2) score += 35;
  if (mine.king !== null) {
    const file = mine.king % 8;
    const rank = mine.color === 'w' ? mine.king >> 3 : 7 - (mine.king >> 3);
    score += sheltered(file, rank) * (1 - ending) + active(file, rank) * ending;
    score += shelter(mine, board) * (1 - ending) * (theirs.count.Q ? 1 : 0.4);
  }
  // Far ahead in an ending: bring the kings together to finish the game.
  if (ending > 0.5 && mine.king !== null && theirs.king !== null
    && mine.material - theirs.material >= 400) {
    const gap = Math.abs((mine.king % 8) - (theirs.king % 8))
      + Math.abs((mine.king >> 3) - (theirs.king >> 3));
    score += (14 - gap) * 5;
  }
  return score + mopUp(mine, theirs);
}

export function evaluate(position) {
  const { board, turn } = position;
  const { w, b } = readBoard(board);
  const phase = [w, b].reduce((sum, side) => sum
    + Object.entries(side.count).reduce((s, [type, n]) => s + WEIGHT[type] * n, 0), 0);
  const ending = 1 - Math.min(FULL, phase) / FULL;
  let white = sideScore(w, b, board, ending, turn === 'b') - sideScore(b, w, board, ending, turn === 'w');
  const [strong, weak] = white > 0 ? [w, b] : [b, w];
  if (hardToWin(strong, weak)) white /= 8;
  // Rounding first, so that the order of adding up never changes the result.
  const score = Math.trunc(Math.round((turn === 'w' ? white : -white) * 100) / 100);
  return score || 0; // never "minus zero"
}
