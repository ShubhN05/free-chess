// The list of themes. A new theme is one new folder and one name added here.
import walnut from './boards/walnut/theme.js';
import classic from './styles/classic/theme.js';
import ivoryEbony from './colours/ivory-ebony/theme.js';

export const THEMES = {
  boards: ['walnut'],
  styles: ['classic'],
  colours: ['ivory-ebony'],
};

export const DEFAULTS = { boards: 'walnut', styles: 'classic', colours: 'ivory-ebony' };

const DEFAULT_THEMES = { boards: walnut, styles: classic, colours: ivoryEbony };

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

const CHECKS = {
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
