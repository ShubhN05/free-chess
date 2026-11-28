// Judging pawns: weaknesses, and pawns with a clear road to promotion.

const DOUBLED = 15;
const LONELY = 14;
const PASSED = [0, 8, 12, 20, 35, 60, 100, 0]; // by how far the pawn has come
const UNSTOPPABLE = 400;

const steps = (a, b) => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3)));

// `mine` and `theirs` describe a side (see evaluate.js); `ending` runs from 0
// (all pieces on the board) to 1 (only kings and pawns).
export function pawnScore(mine, theirs, board, ending, theirTurn) {
  const forward = mine.color === 'w' ? 8 : -8;
  let score = 0;
  for (let file = 0; file < 8; file++) {
    const count = mine.pawnsOnFile[file];
    if (!count) continue;
    if (count > 1) score -= (count - 1) * DOUBLED;
    if (!mine.pawnsOnFile[file - 1] && !mine.pawnsOnFile[file + 1]) score -= count * LONELY;
  }
  for (const { square, file, rank } of mine.pawns) {
    // Passed: no enemy pawn ahead on this file or beside it, nor an own pawn in front.
    const ahead = other => (mine.color === 'w' ? (other >> 3) > (square >> 3) : (other >> 3) < (square >> 3));
    const stopped = theirs.pawns.some(p => Math.abs(p.file - file) <= 1 && ahead(p.square))
      || mine.pawns.some(p => p.file === file && ahead(p.square));
    if (stopped) continue;
    score += PASSED[rank] * (1 + ending);
    // In the ending the kings race the pawn.
    if (rank >= 3 && mine.king !== null && theirs.king !== null) {
      const next = square + forward;
      score += ending * (steps(theirs.king, next) * 5 - steps(mine.king, next) * 3);
    }
    if (theirs.pieces === 0 && theirs.king !== null) {
      const goal = mine.color === 'w' ? 56 + file : file;
      const needed = Math.min(5, 7 - rank);
      const clear = Array.from({ length: 7 - rank }, (_, i) => board[square + forward * (i + 1)])
        .every(piece => !piece);
      if (clear && steps(theirs.king, goal) - (theirTurn ? 1 : 0) > needed) score += UNSTOPPABLE;
    }
  }
  return score;
}
