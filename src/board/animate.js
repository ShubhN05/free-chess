// Shows one planned move: pieces fly, and a captured piece is struck and breaks.
// The view says what a piece in the air looks like and where each square is.
import { flightFrames } from './flight.js';

const GLIDE = 300;
const HOP = 430;
const STRIKE = 520;
const BREAK = 520;

const random = (low, high) => low + Math.random() * (high - low);

// Irregular pieces of a 2 by 4 grid, as clip paths.
function shardShapes() {
  const rows = [0, 24, 50, 74, 100];
  const middle = rows.map((_, i) => (i === 0 || i === 4 ? 50 : random(36, 64)));
  return rows.slice(1).flatMap((bottom, i) => [0, 1].map(side => {
    const [outer, top, low] = [side * 100, middle[i], middle[i + 1]];
    return `polygon(${outer}% ${rows[i]}%, ${top}% ${rows[i]}%, ${low}% ${bottom}%, ${outer}% ${bottom}%)`;
  }));
}

function box(className, styles) {
  const element = document.createElement('div');
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value);
  return element;
}

// `job` is { plan, dragged }. Returns { done, cancel() }.
export function playMotion(view, { plan, dragged }) {
  const elements = [];
  const animations = [];
  let cancelled = false;

  const add = element => {
    elements.push(element);
    view.layer.append(element);
    return element;
  };
  const animate = (element, frames, options) => {
    const animation = element.animate(frames, { fill: 'both', ...options });
    animations.push(animation);
    // A hidden tab may never finish an animation, so a timer backs it up.
    return Promise.race([
      animation.finished,
      new Promise(resolve => setTimeout(resolve, options.duration + 400)),
    ]);
  };

  // A piece standing on a square until it is moved or broken.
  function stand(piece, square, front = false) {
    const actor = view.actor(piece, square);
    const place = view.place(square);
    add(actor.element);
    actor.element.style.transform = actor.transform({ ...place, lift: 0 });
    if (front) actor.element.style.zIndex = '10000';
    return { actor, place };
  }

  function burst(square, victim, attacker) {
    const { actor, place } = victim;
    const base = actor.element.style.transform;
    actor.element.remove();
    const { x, y, unit } = view.centre(square);
    const colour = view.spark(attacker);
    const parts = shardShapes().map((shape, i) => {
      const shard = add(actor.element.cloneNode(true));
      shard.style.clipPath = shape;
      const dx = (i % 2 ? 1 : -1) * random(0.2, 0.75) * place.unit;
      const dy = random(-0.35, 0.45) * place.unit;
      return animate(shard, [
        { transform: base, opacity: 1 },
        { transform: `translate(${dx * 0.7}px, ${dy - place.unit * 0.25}px) ${base}`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${dy + place.unit * 0.55}px) ${base}`, opacity: 0 },
      ], { duration: BREAK, easing: 'cubic-bezier(.3,.1,.7,1)' });
    });

    const size = unit * 1.7;
    const flash = add(box('flash', {
      width: `${size}px`, height: `${size}px`, '--flash': colour,
    }));
    const at = scale => `translate(${x - size / 2}px, ${y - size / 2}px) scale(${scale})`;
    parts.push(animate(flash, [
      { transform: at(0.2), opacity: 1 },
      { transform: at(1), opacity: 0 },
    ], { duration: BREAK * 0.7, easing: 'ease-out' }));

    for (let i = 0; i < 14; i += 1) {
      const spark = add(box('spark', { '--flash': colour }));
      const angle = (i / 14) * Math.PI * 2 + random(-0.2, 0.2);
      const far = random(0.5, 1.15) * unit;
      parts.push(animate(spark, [
        { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1 },
        {
          transform: `translate(${x + Math.cos(angle) * far}px, ${y + Math.sin(angle) * far * 0.7}px) scale(.2)`,
          opacity: 0,
        },
      ], { duration: BREAK * random(0.65, 1), easing: 'ease-out' }));
    }
    return Promise.all(parts);
  }

  async function run() {
    const { moves, captured } = plan;
    const attacker = moves[0].piece;
    const victim = captured && stand(captured.piece, captured.square);
    const flights = moves.flatMap((move, i) => {
      // A dragged piece is already on its square.
      if (dragged && i === 0) return [];
      const { actor, place } = stand(move.piece, move.from, true);
      const hop = move.piece.toUpperCase() === 'N';
      const strike = i === 0 && Boolean(captured);
      let duration = hop ? HOP : GLIDE;
      if (strike) duration = STRIKE;
      const frames = flightFrames(place, view.place(move.to), { hop, strike })
        .map(point => ({ offset: point.offset, transform: actor.transform(point) }));
      return [animate(actor.element, frames, { duration, easing: 'ease-in-out' })];
    });
    await Promise.all(flights);
    if (cancelled || !victim) return;
    await burst(captured.square, victim, attacker);
  }

  return {
    done: run(),
    cancel() {
      cancelled = true;
      animations.forEach(animation => animation.cancel());
      elements.forEach(element => element.remove());
    },
  };
}
