// The board. It draws what it is told and reports taps and drops. How the
// pieces look is up to its view: flat by default, or a scene (../scene).
import { squareName } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { cellOf } from './layout.js';
import { createDragTracker } from './drag.js';
import { createOverlay, starElement } from './marks.js';
import { createFlatView } from './flat-view.js';
import { createMotionQueue } from '../queue.js';
import { playMotion } from '../animate.js';

export function createBoard(container, {
  onTap, onDragStart, onDrop, canDrag, describe,
}, createView = createFlatView) {
  // What the squares show now; during a move it differs from the newest position.
  let position = Array(64).fill(null);
  let highlights = { selected: null, targets: [], lastMove: null, check: null };
  let marks = { stars: [], marks: [], arrows: [] };
  let orientation = 'w';
  let theme = null;
  let lifted = null; // the square whose piece is being dragged
  let ghost = null;
  let motion = true;
  let dropped = null; // the last drag, so the move it made is not replayed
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

  const view = createView({
    container,
    frame,
    grid,
    state: () => ({ position, orientation, highlights, theme, lifted }),
    // A new size moves every square, so a move in the air is finished first.
    resized: () => queue.finish(),
  });
  const queue = createMotionQueue({
    play: job => playMotion(view, job),
    draw(board) { position = board; draw(); },
  });

  function draw() {
    const latest = queue.latest() ?? position;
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
        describe(squareName(square), latest[square], { starred, marked, hinted }));
      const name = squareName(square);
      button.replaceChildren(...[
        col === 0 && el('span', { class: 'coord rank', 'aria-hidden': 'true' }, name[1]),
        row === 7 && el('span', { class: 'coord file', 'aria-hidden': 'true' }, name[0]),
        piece && theme && view.squarePiece(piece, square),
        starred && starElement(),
      ].filter(Boolean));
    });
    overlay.draw(marks.arrows, orientation);
    if (theme) view.draw();
  }

  function removeGhost() {
    ghost?.remove();
    ghost = null;
    lifted = null;
  }

  const tracker = createDragTracker({
    canDrag,
    onTap,
    onDragStart(from) {
      lifted = from;
      ghost = view.ghost(position[from]);
      onDragStart(from);
      draw();
    },
    onDragMove(x, y) {
      ghost?.move(x, y);
    },
    onDrop(from, to) {
      // The piece goes home first; only setPosition moves it.
      removeGhost();
      draw();
      dropped = to === null ? null : { from, to };
      onDrop(from, to);
    },
  });

  const { surface } = view;
  const point = event => view.locate(event);
  const listen = (type, handler) =>
    surface.addEventListener(type, handler, { signal: listeners.signal });
  listen('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    dropped = null;
    // A player never has to wait: a touch ends any move still in the air.
    if (queue.busy()) queue.finish();
    const start = point(event);
    if (start.square !== null) surface.setPointerCapture(event.pointerId);
    tracker.down(start);
  });
  listen('pointermove', event => tracker.move(point(event)));
  listen('pointerup', event => tracker.up(point(event)));
  listen('pointercancel', event => tracker.cancel(point(event)));
  listen('lostpointercapture', event => tracker.cancel(point(event)));

  return {
    // With the move that led here, the pieces are seen to travel.
    setPosition(board, move = null) {
      const dragged = Boolean(move && dropped
        && move.from === dropped.from && move.to === dropped.to);
      const before = queue.latest();
      queue.push(board, move, { animate: motion && theme !== null, dragged });
      if (before && queue.latest() !== before) dropped = null;
    },
    setHighlights(next) { highlights = next; draw(); },
    // Stars to collect, squares to point out and arrows showing an idea.
    setMarks(next) { marks = next; draw(); },
    setOrientation(color) {
      const turned = color !== orientation;
      orientation = color;
      if (turned && queue.busy()) queue.finish();
      else draw();
    },
    setTheme(next) { theme = next; view.setTheme(next); draw(); },
    setMotion(on) {
      motion = on;
      if (!on) queue.finish();
    },
    // Resolves when no piece is moving.
    settled: () => queue.settled(),
    holding: () => tracker.holding(),
    released: () => tracker.released(),
    destroy() {
      listeners.abort();
      queue.finish();
      removeGhost();
      view.destroy();
      frame.remove();
    },
  };
}
