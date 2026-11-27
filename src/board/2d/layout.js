// Where each square sits on screen. orientation is the side shown at the bottom.

export function cellOf(square, orientation) {
  const file = square % 8;
  const rank = Math.floor(square / 8);
  return orientation === 'w' ? { col: file, row: 7 - rank } : { col: 7 - file, row: rank };
}

// The square under point (x, y) of a board `size` pixels wide, or null.
export function squareAt(x, y, size, orientation) {
  if (!(x >= 0 && y >= 0 && x < size && y < size)) return null;
  const col = Math.floor(x / (size / 8));
  const row = Math.floor(y / (size / 8));
  return orientation === 'w' ? (7 - row) * 8 + col : row * 8 + (7 - col);
}
