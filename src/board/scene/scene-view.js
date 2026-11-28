// The board as a scene: a room, a tilted stone board and picture pieces that
// stand on it. It offers the same members as the flat view (../2d/flat-view.js).
// The squares are real buttons on the tilted board, so marks, hints, the
// keyboard and screen readers work as on the flat board.
import { el } from '../../shared/dom.js';
import { worldPath } from '../../../themes/index.js';
import { applyThemeColours, pieceNode, colourOf } from '../2d/pieces.js';
import {
  cameraFor, sceneLayout, squarePlace, spriteBox, squareTouched,
} from './camera.js';

export function createSceneView({ container, frame, grid, state, resized }) {
  const room = el('div', { class: 'scene-room', 'aria-hidden': 'true' });
  const layer = el('div', { class: 'figures', 'aria-hidden': 'true' });
  const stage = el('div', { class: 'scene' });
  frame.replaceWith(stage);
  stage.append(room, frame, layer);
  container.classList.add('has-scene');

  const standing = new Map(); // square → { piece, element, box }
  let world = null;
  let camera = null;
  let layout = null;
  let seen = 0; // the width the layout was made for

  const kind = piece => world.pieces[colourOf(piece)][piece.toUpperCase()];

  function arrange() {
    const width = stage.clientWidth;
    if (!world || !width) return false;
    seen = width;
    camera = cameraFor(width);
    const tallest = Math.max(...Object.values(world.pieces.w).map(piece => piece.tall));
    layout = sceneLayout(width, camera, tallest, world.margin);
    const { size, centre, height } = layout;
    stage.style.height = `${height}px`;
    Object.assign(frame.style, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${centre.x - size / 2}px`,
      top: `${centre.y - size / 2}px`,
      padding: `${size * world.margin}px`,
      transform: `perspective(${camera.distance * size}px) rotateX(${camera.tilt}deg)`,
    });
    frame.style.setProperty('--edge', `${size * 0.035}px`);
    return true;
  }

  const place = square => squarePlace(square, state().orientation, layout, camera, world.margin);

  // A figure of the right shape for a square `unit` pixels wide.
  function figure(piece, unit, extra) {
    const box = spriteBox({ x: 0, y: 0, unit }, kind(piece));
    const side = colourOf(piece) === 'w' ? 'white' : 'black';
    const element = el('div', { class: `figure ${side} ${extra}`.trim() }, pieceNode(piece, state().theme));
    element.style.width = `${box.width}px`;
    element.style.height = `${box.height}px`;
    return { element, width: box.width, height: box.height };
  }

  // Puts a figure on every occupied square, keeping those already there.
  function draw() {
    if (!layout && !arrange()) return;
    const { position, lifted } = state();
    for (let square = 0; square < 64; square += 1) {
      const piece = position[square];
      let here = standing.get(square);
      if (here && (here.piece !== piece || here.layout !== layout)) {
        here.element.remove();
        standing.delete(square);
        here = null;
      }
      if (!piece) continue;
      const at = place(square);
      if (!here) {
        const made = figure(piece, at.unit, '');
        here = { piece, layout, element: made.element };
        standing.set(square, here);
        layer.append(here.element);
      }
      here.box = spriteBox(at, kind(piece));
      Object.assign(here.element.style, {
        left: `${here.box.left}px`,
        top: `${here.box.top}px`,
        width: `${here.box.width}px`,
        height: `${here.box.height}px`,
        zIndex: String(Math.round(at.y)),
      });
      here.element.classList.toggle('lifted', lifted === square);
    }
  }

  const sizes = new ResizeObserver(() => {
    if (stage.clientWidth === seen || !arrange()) return;
    resized();
    draw();
  });
  sizes.observe(stage);

  return {
    surface: stage,
    layer,
    draw,
    place,
    squarePiece: () => null,
    spark: piece => world.sparks[colourOf(piece)],

    // Effects happen around the middle of a figure, above its feet.
    centre(square) {
      const { x, y, unit } = place(square);
      return { x, y: y - unit * 0.55, unit };
    },

    setTheme(theme) {
      world = theme.world;
      applyThemeColours(frame, theme);
      room.style.backgroundImage = `url("${worldPath(world, world.room)}")`;
      frame.style.backgroundImage = `url("${worldPath(world, world.board)}")`;
      layout = null;
    },

    locate(event) {
      const box = stage.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (!layout) return { id: event.pointerId, x, y, square: null };
      const { orientation, highlights, lifted } = state();
      const figures = [...standing].filter(([square]) => square !== lifted)
        .map(([square, here]) => ({ square, ...here.box }));
      const square = squareTouched({ x, y }, {
        orientation,
        layout,
        camera,
        margin: world.margin,
        figures,
        targets: highlights.targets.map(target => target.square),
        dragging: lifted !== null,
      });
      return { id: event.pointerId, x, y, square };
    },

    // The figure that follows the finger during a drag.
    ghost(piece) {
      const { element, width, height } = figure(piece, layout.size / 8, 'actor dragging');
      layer.append(element);
      return {
        move(x, y) { element.style.transform = `translate(${x - width / 2}px, ${y - height * 0.8}px)`; },
        remove: () => element.remove(),
      };
    },

    // A figure in the air.
    actor(piece, square) {
      const home = place(square);
      const { element, width, height } = figure(piece, home.unit, 'actor');
      element.style.zIndex = String(Math.round(home.y));
      return {
        element,
        transform({ x, y, unit, lift = 0 }) {
          const raised = y - height - lift * unit * 0.6;
          return `translate(${x - width / 2}px, ${raised}px) scale(${unit / home.unit})`;
        },
      };
    },

    destroy() {
      sizes.disconnect();
      standing.clear();
      container.classList.remove('has-scene');
      stage.remove();
    },
  };
}
