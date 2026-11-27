// Where an arrow goes on a board 8 units wide.
import { cellOf } from './layout.js';

const SHORT = 0.3; // how far before the target's centre the line stops
const HEAD_LONG = 0.34;
const HEAD_WIDE = 0.52;

const centre = (square, orientation) => {
  const { col, row } = cellOf(square, orientation);
  return [col + 0.5, row + 0.5];
};

export function arrowLine(from, to, orientation) {
  const [x1, y1] = centre(from, orientation);
  const [x, y] = centre(to, orientation);
  const length = Math.hypot(x - x1, y - y1) || 1;
  return { x1, y1, x2: x - ((x - x1) / length) * SHORT, y2: y - ((y - y1) / length) * SHORT };
}

// The three corners of the arrow's head: tip first.
export function arrowHead({ x1, y1, x2, y2 }) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const side = HEAD_WIDE / 2;
  return [
    [x2 + ux * HEAD_LONG, y2 + uy * HEAD_LONG],
    [x2 - uy * side, y2 + ux * side],
    [x2 + uy * side, y2 - ux * side],
  ];
}
