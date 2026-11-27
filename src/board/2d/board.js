// The flat board. It draws what it is told and reports taps and drops.
// A 3D board must offer the same methods.
import { squareName } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { cellOf, squareAt } from './layout.js';
import { createDragTracker } from './drag.js';
import { pieceElement, applyThemeColours } from './pieces.js';
import { createOverlay, starElement } from './marks.js';

export function createBoard(container, { onTap, onDragStart, onDrop, canDrag, describe }) {
  let position = Array(64).fill(null);
  let highlights = { selected: null, targets: [], lastMove: null, check: null };
  let marks = { stars: [], marks: [], arrows: [] };
  let orientation = 'w';
  let theme = null;
  let lifted = null; // the square whose piece is being dragged
  let ghost = null;
  const listeners = new AbortController();

  const grid = el('div', { class: 'board' });
  const frame = el('div', { class: 'board-frame' }, grid);
  const squares = Array.from({ length: 64 }, (_, square) => el('button', {
    type: 'button',
    // Keyboard activation only; pointers are handled by the drag tracker.
    onclick: event => { if (event.detail === 0) onTap(square); },
  }));
  const overlay = createOverlay();
  grid.append(...squares, overlay.element);
  container.append(frame);

  function draw() {
    squares.forEach((button, square) => {
      const { col, row } = cellOf(square, orientation);
      const piece = position[square];
      const target = highlights.targets.find(t => t.square === square);
      const dark = (square % 8 + Math.floor(square / 8)) % 2 === 0;
      const starred = marks.stars.includes(square);
      const marked = marks.marks.includes(square);
      const hinted = [highlights.hint?.from, highlights.hint?.to, highlights.hint?.square]
        .includes(square);
      button.className = ['sq', dark ? 'dark' : 'light',
        marked && 'marked',
        starred && 'starred',
        highlights.selected === square && 'selected',
        highlights.check === square && 'in-check',
        (highlights.lastMove?.from === square || highlights.lastMove?.to === square) && 'last',
        target && (target.capture ? 'capture' : 'target'),
        hinted && 'hinted',
        lifted === square && 'lifted'].filter(Boolean).join(' ');
      button.style.gridColumn = col + 1;
      button.style.gridRow = row + 1;
      button.setAttribute('aria-label',
        describe(squareName(square), piece, { starred, marked, hinted }));
      const name = squareName(square);
      button.replaceChildren(...[
        col === 0 && el('span', { class: 'coord rank', 'aria-hidden': 'true' }, name[1]),
        row === 7 && el('span', { class: 'coord file', 'aria-hidden': 'true' }, name[0]),
        piece && theme && pieceElement(piece, theme.style),
        starred && starElement(),
      ].filter(Boolean));
    });
    overlay.draw(marks.arrows, orientation);
  }

  function removeGhost() {
    ghost?.remove();
    ghost = null;
    lifted = null;
  }

  function point(event) {
    const box = grid.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    return { id: event.pointerId, x, y, square: squareAt(x, y, box.width, orientation) };
  }

  const tracker = createDragTracker({
    canDrag,
    onTap,
    onDragStart(from) {
      lifted = from;
      ghost = el('div', { class: 'ghost' }, pieceElement(position[from], theme.style));
      grid.append(ghost);
      onDragStart(from);
      draw();
    },
    onDragMove(x, y) {
      if (ghost) ghost.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    },
    onDrop(from, to) {
      // The piece goes home first; only setPosition moves it.
      removeGhost();
      draw();
      onDrop(from, to);
    },
  });

  const listen = (type, handler) =>
    grid.addEventListener(type, handler, { signal: listeners.signal });
  listen('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    const start = point(event);
    if (start.square !== null) grid.setPointerCapture(event.pointerId);
    tracker.down(start);
  });
  listen('pointermove', event => tracker.move(point(event)));
  listen('pointerup', event => tracker.up(point(event)));
  listen('pointercancel', event => tracker.cancel(point(event)));
  listen('lostpointercapture', event => tracker.cancel(point(event)));

  return {
    setPosition(board) { position = board; draw(); },
    setHighlights(next) { highlights = next; draw(); },
    // Stars to collect, squares to point out and arrows showing an idea.
    setMarks(next) { marks = next; draw(); },
    setOrientation(color) { orientation = color; draw(); },
    setTheme(next) { theme = next; applyThemeColours(frame, next); draw(); },
    destroy() {
      listeners.abort();
      removeGhost();
      frame.remove();
    },
  };
}
