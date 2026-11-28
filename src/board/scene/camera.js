// Where things are on a tilted board. No page code here.
// The board is a square of `size` pixels, seen with the same maths as the CSS
// `perspective(d) rotateX(tilt)` about its centre. Plane points are measured
// from that centre; screen points of a scene from its top left corner.
import { cellOf, squareAt } from '../2d/layout.js';

const FOOT = 0.27; // how far below a square's middle a piece stands, in squares
const EDGE = 0.035; // the visible thickness of the stone, as a share of its size
const DOT = 0.2; // how near the middle of a square counts as its dot, in squares

// A narrow screen looks from higher up, so the far squares stay easy to tap.
export const cameraFor = width => ({ tilt: width < 520 ? 22 : 28, distance: 2.6 });

const angle = camera => (camera.tilt * Math.PI) / 180;

export function project({ x, y }, size, camera) {
  const d = camera.distance * size;
  const scale = d / (d - y * Math.sin(angle(camera)));
  return { x: x * scale, y: y * Math.cos(angle(camera)) * scale, scale };
}

export function unproject({ x, y }, size, camera) {
  const d = camera.distance * size;
  const [sin, cos] = [Math.sin(angle(camera)), Math.cos(angle(camera))];
  const flat = (y * d) / (d * cos + y * sin);
  return { x: (x * (d - flat * sin)) / d, y: flat };
}

const cellSize = (size, margin) => (size * (1 - 2 * margin)) / 8;

// The size of the whole scene `width` pixels wide, and where the board sits in it.
export function sceneLayout(width, camera, tallest, margin) {
  // The near edge is the widest part, and just fits.
  const widest = camera.distance / (camera.distance - 0.5 * Math.sin(angle(camera)));
  const size = (width * 0.985) / widest;
  const top = project({ x: 0, y: -size / 2 }, size, camera).y;
  const bottom = project({ x: 0, y: size / 2 }, size, camera).y;
  const cell = cellSize(size, margin);
  const far = project({ x: 0, y: -size / 2 + size * margin + cell * (0.5 + FOOT) }, size, camera);
  // Room above the board: for the tallest far piece, and to see the room behind.
  const above = Math.max(tallest * cell * far.scale - (far.y - top) + 8, width * 0.16);
  return {
    width,
    size,
    height: Math.ceil(above + bottom - top + size * EDGE + 8),
    centre: { x: width / 2, y: above - top },
  };
}

// For one square: where a piece stands (x, y), how wide the square looks
// (unit) and where its middle is (mid).
export function squarePlace(square, orientation, { size, centre }, camera, margin) {
  const cell = cellSize(size, margin);
  const { col, row } = cellOf(square, orientation);
  const x = (col - 3.5) * cell;
  const y = (row - 3.5) * cell;
  const foot = project({ x, y: y + FOOT * cell }, size, camera);
  const mid = project({ x, y }, size, camera);
  return {
    x: centre.x + foot.x,
    y: centre.y + foot.y,
    unit: cell * mid.scale,
    mid: { x: centre.x + mid.x, y: centre.y + mid.y },
  };
}

// The square lying under a screen point, or null.
export function squareFromPoint(point, orientation, { size, centre }, camera, margin) {
  const flat = unproject({ x: point.x - centre.x, y: point.y - centre.y }, size, camera);
  const inner = cellSize(size, margin) * 8;
  return squareAt(flat.x + inner / 2, flat.y + inner / 2, inner, orientation);
}

// The screen box of a piece picture standing at `place`.
export function spriteBox({ x, y, unit }, { width, height, tall }) {
  const high = tall * unit;
  const wide = (high * width) / height;
  return { left: x - wide / 2, top: y - high, width: wide, height: high };
}

// The square of the front-most figure under a point. The outer edges of a
// picture are mostly empty, so only its middle counts.
export function spriteAt(sprites, x, y) {
  let best = null;
  for (const sprite of sprites) {
    const spare = sprite.width * 0.15;
    const inside = x >= sprite.left + spare && x <= sprite.left + sprite.width - spare
      && y >= sprite.top && y <= sprite.top + sprite.height;
    if (inside && (!best || sprite.top + sprite.height > best.top + best.height)) best = sprite;
  }
  return best?.square ?? null;
}

// A figure stands in front of the squares behind it, so a touch can mean either
// one. In order: a figure you can move onto; a move behind the figure, when its
// dot is touched or a piece is being dropped; otherwise the figure touched.
export function pickSquare({ ground, hit, targets, onMarker = false, dragging = false }) {
  if (hit !== null && targets.includes(hit)) return hit;
  const move = ground !== null && targets.includes(ground);
  if (move && (onMarker || dragging)) return ground;
  return hit ?? ground;
}

// The square meant by a touch at a screen point. `figures` are their boxes.
export function squareTouched(point, {
  orientation, layout, camera, margin, figures, targets, dragging = false,
}) {
  const ground = squareFromPoint(point, orientation, layout, camera, margin);
  let onMarker = false;
  if (ground !== null) {
    const { mid, unit } = squarePlace(ground, orientation, layout, camera, margin);
    onMarker = Math.hypot(point.x - mid.x, point.y - mid.y) <= unit * DOT;
  }
  const hit = spriteAt(figures, point.x, point.y);
  return pickSquare({ ground, hit, targets, onMarker, dragging });
}
