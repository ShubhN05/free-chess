// What moved between two positions, so a board can animate it. No page code here.
// Squares are 0..63; a board is an array of letters ('P' white, 'p' black) or null.

const isWhite = piece => piece === piece.toUpperCase();
const fileOf = square => square % 8;
const rankOf = square => Math.floor(square / 8);

// The plan for one forward move, or null when the change is anything else
// (undo, a new game, a loaded position), which is then drawn without movement.
export function planMotion(before, after, move) {
  if (!move) return null;
  const { from, to } = move;
  const piece = before[from];
  const arrives = after[to];
  if (!piece || !arrives || after[from] !== null || isWhite(piece) !== isWhite(arrives)) return null;
  const kind = piece.toUpperCase();
  if (arrives !== piece && !(kind === 'P' && (rankOf(to) === 0 || rankOf(to) === 7))) return null;

  const moves = [{ from, to, piece, arrives }];
  let captured = before[to] ? { square: to, piece: before[to] } : null;

  // En passant: the pawn that leaves stands beside the destination.
  if (!captured && kind === 'P' && fileOf(from) !== fileOf(to)) {
    const square = rankOf(from) * 8 + fileOf(to);
    if (!before[square]) return null;
    captured = { square, piece: before[square] };
  }
  if (captured && isWhite(captured.piece) === isWhite(piece)) return null;

  // Castling: the rook crosses the king.
  if (kind === 'K' && Math.abs(fileOf(to) - fileOf(from)) === 2) {
    const short = fileOf(to) === 6;
    const home = rankOf(from) * 8;
    const rookFrom = home + (short ? 7 : 0);
    const rookTo = home + (short ? 5 : 3);
    const rook = before[rookFrom];
    if (!rook || rook.toUpperCase() !== 'R' || after[rookTo] !== rook) return null;
    moves.push({ from: rookFrom, to: rookTo, piece: rook, arrives: rook });
  }

  // Every other square must be as it was.
  const changed = new Set(moves.flatMap(m => [m.from, m.to]));
  if (captured) changed.add(captured.square);
  if (captured && captured.square !== to && after[captured.square] !== null) return null;
  for (let square = 0; square < 64; square += 1) {
    if (!changed.has(square) && before[square] !== after[square]) return null;
  }
  return { moves, captured };
}
