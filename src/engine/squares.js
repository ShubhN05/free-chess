// Squares are numbers 0..63: a1 = 0, h1 = 7, a8 = 56, h8 = 63.
const FILES = 'abcdefgh';

export const fileOf = square => square & 7;
export const rankOf = square => square >> 3;

export function squareName(square) {
  return FILES[fileOf(square)] + (rankOf(square) + 1);
}

export function squareIndex(name) {
  if (typeof name !== 'string' || !/^[a-h][1-8]$/.test(name)) return null;
  return (Number(name[1]) - 1) * 8 + FILES.indexOf(name[0]);
}

// The square (df files, dr ranks) away, or -1 if that leaves the board.
export function offset(square, df, dr) {
  const file = fileOf(square) + df;
  const rank = rankOf(square) + dr;
  return file < 0 || file > 7 || rank < 0 || rank > 7 ? -1 : rank * 8 + file;
}
