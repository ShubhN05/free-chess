// The path of a piece in the air, as a list of key moments. A place is
// { x, y, unit }: a point on screen and the width of a square there.
// `lift` is the height above the board, in squares.

const POINTS = {
  glide: [[0, 0, 0], [0.5, 0.5, 0], [1, 1, 0]],
  hop: [[0, 0, 0], [0.25, 0.2, 0.75], [0.5, 0.5, 1], [0.75, 0.8, 0.75], [1, 1, 0]],
  // Rise, draw back, then lunge. Each row is [moment, share of the way, lift].
  strike: [[0, 0, 0], [0.3, -0.12, 0.45], [0.45, -0.12, 0.55], [0.78, 0.55, 0.7], [1, 1, 0]],
};

const between = (a, b, t) => a + (b - a) * t;

export function flightFrames(from, to, { hop = false, strike = false } = {}) {
  let points = POINTS.glide;
  if (hop) points = POINTS.hop;
  if (strike) points = POINTS.strike;
  return points.map(([offset, share, lift]) => ({
    offset,
    x: between(from.x, to.x, share),
    y: between(from.y, to.y, share),
    unit: between(from.unit, to.unit, share),
    lift,
  }));
}
