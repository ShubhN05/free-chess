import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { THEMES, DEFAULTS, validateTheme, loadTheme } from '../../themes/index.js';

const KINDS = ['boards', 'styles', 'colours'];

// WCAG contrast ratio between two #rrggbb colours.
function contrast(a, b) {
  const luminance = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test('every theme folder is listed and complete', async () => {
  for (const kind of KINDS) {
    const folders = readdirSync('themes/' + kind).filter(f => statSync(`themes/${kind}/${f}`).isDirectory());
    assert.deepEqual(folders.sort(), [...THEMES[kind]].sort());
    assert.ok(THEMES[kind].includes(DEFAULTS[kind]));
    for (const id of THEMES[kind]) {
      const theme = await loadTheme(kind, id, path => import(new URL(path, new URL('../../themes/index.js', import.meta.url))));
      assert.equal(theme.id, id);
      assert.equal(validateTheme(kind, theme), true, id);
    }
  }
});

test('broken or unknown themes fall back to the default', async () => {
  const cases = [
    loadTheme('boards', 'nope'),
    loadTheme('boards', '__proto__'),
    loadTheme('boards', 'walnut', async () => { throw new SyntaxError('broken'); }),
    loadTheme('boards', 'walnut', async () => ({ default: { id: 'walnut', light: 'red' } })),
    loadTheme('boards', 'walnut', async () => ({})),
  ];
  for (const theme of await Promise.all(cases)) {
    assert.equal(theme.id, 'walnut');
    assert.equal(validateTheme('boards', theme), true);
  }
});

test('the default import path works', async () => {
  for (const kind of KINDS) {
    let used;
    await loadTheme(kind, DEFAULTS[kind], async path => { used = path; return import('../../themes/' + path.slice(2)); });
    assert.equal(used, `./${kind}/${DEFAULTS[kind]}/theme.js`);
  }
});

test('piece drawings are safe, colourless markup', async () => {
  const classic = await loadTheme('styles', 'classic');
  assert.equal(new Set(Object.values(classic.pieces)).size, 6);
  const withKing = K => validateTheme('styles', { ...classic, pieces: { ...classic.pieces, K } });
  for (const bad of ['', 'text', '<script>x</script>', '<use href="#a"/>', '<foreignObject/>',
    '<image href="http://x/y.png"/>', '<style>path{}</style>', '<path d="M0 0" style="fill:red"/>',
    '<path d="M0 0" fill="red"/>', '<path d="M0 0" stroke="red"/>',
    '<path d="M0 0" transform="url(#a)"/>', '<circle r="3" onload="x()"/>',
    '<path d="M0 0">', '<g><path d="M0 0"/>', '<path d="M0 0"/></g>', '<path d="&#x4d;0 0"/>',
    '<path d="M0 0" d="M1 1"/>', '<path d="M0 0" fill="None"/>', '<path d="M0 0"/><path',
    '<path d="M0 0"/>text', 5])
    assert.equal(withKing(bad), false, String(bad));
  assert.equal(withKing('<g transform="translate(1 1)"><path d="M0 0" fill="none"/></g>'), true);
});

test('incomplete themes are refused', () => {
  assert.equal(validateTheme('boards', null), false);
  assert.equal(validateTheme('colours', { id: 'x', name: 'X', white: { fill: '#ffffff' } }), false);
  assert.equal(validateTheme('styles', { id: 'x', name: 'X', pieces: { K: '<path d="M0 0"/>' } }), false);
  assert.equal(validateTheme('nothing', { id: 'x', name: 'X' }), false);
});

test('pieces stay visible on every board', async () => {
  for (const colourId of THEMES.colours) {
    const colours = await loadTheme('colours', colourId);
    assert.ok(contrast(colours.white.fill, colours.black.fill) >= 4.5, colourId);
    for (const side of [colours.white, colours.black]) {
      assert.ok(contrast(side.fill, side.line) >= 3, colourId);
      for (const boardId of THEMES.boards) {
        const board = await loadTheme('boards', boardId);
        for (const square of [board.light, board.dark]) // outline or body must stand out
          assert.ok(Math.max(contrast(side.fill, square), contrast(side.line, square)) >= 3,
            `${colourId} on ${boardId}`);
      }
    }
  }
});
