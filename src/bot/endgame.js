// Knowing how to finish: driving a lone king to where it can be mated.

const fileGap = (a, b) => Math.abs((a % 8) - (b % 8));
const rankGap = (a, b) => Math.abs((a >> 3) - (b >> 3));
const apart = (a, b) => fileGap(a, b) + rankGap(a, b);
const fromCentre = s => Math.abs((s % 8) - 3.5) + Math.abs((s >> 3) - 3.5);
const isDark = s => ((s % 8) + (s >> 3)) % 2 === 0;

const DARK_CORNERS = [0, 63]; // a1, h8
const LIGHT_CORNERS = [7, 56]; // h1, a8

const lone = side => side.pieces === 0 && side.pawns.length === 0;

// A bonus for the side that is mating a king with no other pieces.
export function mopUp(strong, weak) {
  if (!lone(weak) || strong.king === null || weak.king === null || strong.pieces < 500) return 0;
  const close = (14 - apart(strong.king, weak.king)) * 10;
  const { N, B, R, Q } = strong.count;
  // Bishop and knight can only mate in a corner of the bishop's colour.
  if (!strong.pawns.length && N === 1 && B === 1 && !R && !Q) {
    const corners = isDark(strong.bishop) ? DARK_CORNERS : LIGHT_CORNERS;
    return close + (14 - Math.min(...corners.map(c => apart(weak.king, c)))) * 30;
  }
  return close + fromCentre(weak.king) * 25;
}

// Without pawns a small lead is seldom enough to win, and two knights never force it.
export function hardToWin(strong, weak) {
  if (strong.pawns.length) return false;
  if (strong.pieces - weak.pieces < 400) return true;
  const { N, B, R, Q } = strong.count;
  return lone(weak) && N === 2 && !B && !R && !Q;
}
