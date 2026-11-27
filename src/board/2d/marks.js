// The drawings Learn adds to a board: stars and arrows.
import { arrowLine, arrowHead } from './arrows.js';

const SVG = 'http://www.w3.org/2000/svg';
const STAR = 'M22.5 3l5.6 12.1 13.2 1.6-9.8 9.1 2.6 13.1-11.6-6.6-11.6 6.6 2.6-13.1-9.8-9.1 13.2-1.6z';

function shape(tag, attributes) {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

export function starElement() {
  const star = shape('svg', { viewBox: '0 0 45 45', 'aria-hidden': 'true', class: 'star' });
  star.append(shape('path', { d: STAR }));
  return star;
}

// One drawing over the whole board for the arrows.
export function createOverlay() {
  const element = shape('svg', { viewBox: '0 0 8 8', 'aria-hidden': 'true', class: 'arrows' });
  return {
    element,
    draw(arrows, orientation) {
      element.replaceChildren(...arrows.flatMap(([from, to]) => {
        const line = arrowLine(from, to, orientation);
        return [
          shape('line', line),
          shape('polygon', { points: arrowHead(line).map(point => point.join()).join(' ') }),
        ];
      }));
    },
  };
}
