// The list of themes. A new theme is one new folder and one name added here.
import walnut from './boards/walnut/theme.js';
import classic from './styles/classic/theme.js';
import ivoryEbony from './colours/ivory-ebony/theme.js';

export const THEMES = {
  boards: ['walnut'],
  styles: ['classic'],
  colours: ['ivory-ebony'],
  worlds: ['wizard-castle'],
};

export const DEFAULTS = { boards: 'walnut', styles: 'classic', colours: 'ivory-ebony' };

// With no world chosen, or a broken one, the classic board is used.
const DEFAULT_THEMES = { boards: walnut, styles: classic, colours: ivoryEbony, worlds: null };

const TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polygon', 'polyline']);
const ATTRIBUTES = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'width', 'height', 'points', 'transform', 'fill',
  'stroke-width', 'stroke-linecap', 'stroke-linejoin']);

const isText = value => typeof value === 'string' && value.length > 0;
const isColour = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function safeAttributes(text) {
  const seen = new Set();
  return [...text.matchAll(/([a-zA-Z0-9-]+)="([^"]*)"/g)].every(([, name, value]) => {
    if (!ATTRIBUTES.has(name) || seen.has(name)) return false;
    seen.add(name);
    return name === 'fill' ? value === 'none' : !value.includes('url(');
  });
}

// A piece drawing may only be a few well-formed, colourless shapes.
function safeDrawing(svg) {
  if (!isText(svg)) return false;
  const tag = /\s*<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9-]+="[^"&<>]*")*)\s*(\/?)>\s*/y;
  let openGroups = 0;
  while (tag.lastIndex < svg.length) {
    const match = tag.exec(svg);
    if (!match) return false;
    const [, closing, name, attributes, selfClosing] = match;
    if (!TAGS.has(name) || !safeAttributes(attributes)) return false;
    if (closing) {
      if (name !== 'g' || attributes || selfClosing || openGroups === 0) return false;
      openGroups -= 1;
    } else if (!selfClosing) {
      if (name !== 'g') return false;
      openGroups += 1;
    }
  }
  return openGroups === 0;
}

// A picture in the world's own folder: a plain name, nothing that points elsewhere.
const isPicture = value => typeof value === 'string' && /^[a-z0-9-]+\.webp$/.test(value);
const isSize = value => Number.isInteger(value) && value > 0 && value < 4000;
const within = (value, low, high) => typeof value === 'number' && value >= low && value <= high;
const isFigure = figure => isPicture(figure?.file) && isSize(figure.width)
  && isSize(figure.height) && within(figure.tall, 0.5, 2.5);

const CHECKS = {
  worlds: t => [t.room, t.board, t.preview].every(isPicture) && within(t.margin, 0, 0.2)
    && [t.sparks?.w, t.sparks?.b].every(isColour)
    && ['w', 'b'].every(side => [...'KQRBNP'].every(kind => isFigure(t.pieces?.[side]?.[kind]))),
  boards: t => [t.light, t.dark, t.frame].every(isColour),
  styles: t => [...'KQRBNP'].every(piece => safeDrawing(t.pieces?.[piece])),
  colours: t => [t.white, t.black].every(side => isColour(side?.fill) && isColour(side?.line)),
};

export function validateTheme(kind, theme) {
  return Object.hasOwn(CHECKS, kind) && Boolean(theme)
    && isText(theme.id) && isText(theme.name) && CHECKS[kind](theme);
}

// A theme that is missing or broken is replaced by the default one.
export async function loadTheme(kind, id, importer = path => import(path)) {
  const fallback = DEFAULT_THEMES[kind];
  if (!THEMES[kind].includes(id)) return fallback;
  try {
    const theme = (await importer(`./${kind}/${id}/theme.js`)).default;
    return validateTheme(kind, theme) && theme.id === id ? theme : fallback;
  } catch {
    return fallback;
  }
}

// Where a world's picture is, as seen from the page.
export const worldPath = (world, file) => `themes/worlds/${world.id}/${file}`;

export const worldFiles = world => [world.room, world.board, world.preview,
  ...['w', 'b'].flatMap(side => Object.values(world.pieces[side]).map(piece => piece.file))];
