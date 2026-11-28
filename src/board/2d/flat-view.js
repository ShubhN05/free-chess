// How the flat board shows its pieces and finds the square under a finger.
// Another view must offer the same members.
import { el } from '../../shared/dom.js';
import { cellOf, squareAt } from './layout.js';
import { pieceElement, applyThemeColours } from './pieces.js';

const SPARK = '#ff9d1f';

export function createFlatView({ frame, grid, state }) {
  const unit = () => grid.clientWidth / 8;

  function place(square) {
    const { col, row } = cellOf(square, state().orientation);
    const size = unit();
    return { x: (col + 0.5) * size, y: (row + 0.5) * size, unit: size };
  }

  return {
    surface: grid,
    layer: grid,
    place,
    centre: place,
    spark: () => SPARK,
    setTheme: theme => applyThemeColours(frame, theme),
    squarePiece: piece => pieceElement(piece, state().theme.style),
    draw() {},
    destroy() {},

    locate(event) {
      const box = grid.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      return { id: event.pointerId, x, y, square: squareAt(x, y, box.width, state().orientation) };
    },

    // The piece that follows the finger during a drag.
    ghost(piece) {
      const element = el('div', { class: 'ghost' }, pieceElement(piece, state().theme.style));
      grid.append(element);
      return {
        move(x, y) { element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; },
        remove: () => element.remove(),
      };
    },

    // A piece in the air.
    actor(piece) {
      const home = unit();
      const size = home * 0.94;
      const element = el('div', { class: 'actor', 'aria-hidden': 'true' },
        pieceElement(piece, state().theme.style));
      element.style.width = `${size}px`;
      element.style.height = `${size}px`;
      return {
        element,
        transform({ x, y, unit: now, lift = 0 }) {
          const scale = (now / home) * (1 + lift * 0.14);
          return `translate(${x - size / 2}px, ${y - size / 2 - lift * now * 0.55}px) scale(${scale})`;
        },
      };
    },
  };
}
