// The shape of the small neural network, and how it is kept in a file.
//
// Inputs: one for each kind of piece on each square, as each side sees the board
// (its own pieces first, its own back rank at the bottom, and turned left to
// right when its king is on the right half). Both views go through the same
// first layer; the side to move's comes first. There is one output for each
// stage of the game, told apart by how many pieces are left.
export const INPUTS = 768;
export const BUCKETS = 8;
export const QA = 255; // the first layer's numbers are stored this many times over
export const QB = 64; // and the second layer's, this many
export const SCALE = 400; // an output of 1 is this many hundredths of a pawn

// 7 turns the view left to right, 0 leaves it.
export function mirrorFor(side, king) {
  if (king < 0) return 0;
  return (king & 7) >= 4 ? 7 : 0;
}

// Which input a piece on a square lights up, seen by `side`.
export function feature(side, piece, square, mirror) {
  const theirs = (piece >> 3) ^ side;
  const seen = (side ? square ^ 56 : square) ^ mirror;
  return (theirs * 6 + (piece & 7) - 1) * 64 + seen;
}

export const bucketOf = pieces => Math.max(0, Math.min(BUCKETS - 1, (pieces - 2) >> 2));

const PARTS = ['weights', 'biases', 'outputs', 'shifts'];
const lengths = hidden => [INPUTS * hidden, hidden, BUCKETS * hidden * 2, BUCKETS];

// Whole numbers of two bytes each, written as text.
export function writeNet(net) {
  const bytes = [];
  for (const part of PARTS) {
    for (const n of net[part]) bytes.push(String.fromCharCode(n & 255, (n >> 8) & 255));
  }
  return { hidden: net.hidden, data: btoa(bytes.join('')) };
}

export function readNet({ hidden, data }) {
  const text = atob(data);
  const sizes = lengths(hidden);
  if (text.length !== sizes.reduce((a, b) => a + b, 0) * 2) throw new Error('Damaged network file');
  const net = { hidden };
  let at = 0;
  PARTS.forEach((part, i) => {
    const list = new Int16Array(sizes[i]);
    for (let k = 0; k < list.length; k++, at += 2) list[k] = text.charCodeAt(at) | (text.charCodeAt(at + 1) << 8);
    net[part] = list;
  });
  return net;
}
