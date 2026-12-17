import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const files = dir => readdirSync(dir, { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => [path.join(dir, f), readFileSync(path.join(dir, f), 'utf8')]);
const imports = text => [...text.matchAll(/from\s+'([^']+)'/g)].map(m => m[1]);

test('parts stay separate', () => {
  for (const [file, text] of [...files('src/screens'), ...files('src/board'), ...files('src/shared')])
    for (const from of imports(text))
      if (from.includes('engine/')) assert.match(from, /engine\/index\.js$/, file);
  for (const [file, text] of files('src/board'))
    for (const from of imports(text)) assert.doesNotMatch(from, /screens|content/, file);
  for (const [file, text] of files('themes'))
    for (const from of imports(text)) assert.doesNotMatch(from, /src\//, file);
  for (const file of ['src/screens/play/controller.js', 'src/screens/play/view-model.js',
    'src/board/2d/layout.js', 'src/board/2d/drag.js'])
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\b(document|window|localStorage)\b/, file);
});

test('the game page exists', () => {
  assert.ok(existsSync('src/screens/play/game-screen.js'));
});

test('the bot stays separate', () => {
  for (const [file, text] of files('src/bot')) {
    for (const from of imports(text))
      if (from.includes('engine/')) assert.match(from, /engine\/index\.js$/, file);
    for (const from of imports(text)) assert.doesNotMatch(from, /screens|board|shared|content/, file);
    if (!/(worker|client)\.js$/.test(file))
      assert.doesNotMatch(text, /\b(document|window|localStorage)\b/, file);
  }
  assert.match(readFileSync('src/screens/play/game-screen.js', 'utf8'), /createBotClient/);
});

test('missing parts of a page element add no text', async () => {
  globalThis.document = {
    createElement: () => ({
      setAttribute() {}, addEventListener() {}, append(...children) { this.children = children; },
    }),
  };
  const { el } = await import('../src/shared/dom.js');
  assert.deepEqual(el('b', {}, 'x', undefined, null, false, [undefined, 'y']).children, ['x', 'y']);
  delete globalThis.document;
});

test('page text is never inserted as markup', () => {
  for (const [file, text] of files('src')) {
    if (file.endsWith('pieces.js')) continue; // checked theme drawings only
    assert.doesNotMatch(text, /innerHTML|outerHTML|insertAdjacentHTML/, file);
  }
});

test('every file the page asks for exists', () => {
  const page = readFileSync('index.html', 'utf8');
  const local = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1])
    .filter(link => !/^(https?:|data:)/.test(link));
  assert.ok(local.length >= 4);
  for (const link of local) assert.ok(existsSync(link), link);
});

test('board square names do not clash with page styles', () => {
  const board = readFileSync('src/board/2d/board.js', 'utf8');
  const built = board.slice(board.indexOf('button.className'), board.indexOf('button.style.gridColumn'));
  const names = [...built.matchAll(/'([a-z][a-z-]*)'/g)].map(m => m[1]);
  assert.ok(names.includes('sq') && names.includes('selected'), names.join(' '));
  const others = readdirSync('styles').filter(f => f !== 'board.css');
  for (const file of others) {
    const css = readFileSync(path.join('styles', file), 'utf8');
    for (const name of names)
      assert.doesNotMatch(css, new RegExp(`[.]${name}(?![A-Za-z0-9_-])`), `.${name} is also styled in ${file}`);
  }
});

test('the learn logic stays separate from the screen', () => {
  for (const [file, text] of files('src/learn')) {
    for (const from of imports(text)) {
      if (from.includes('engine/')) assert.match(from, /engine\/index\.js$/, file);
      assert.doesNotMatch(from, /screens|board|shared|bot/, file);
    }
    assert.doesNotMatch(text, /(document|window|localStorage)/, file);
  }
  assert.doesNotMatch(readFileSync('src/screens/learn/library-model.js', 'utf8'),
    /(document|window|localStorage)/);
  for (const name of ['lesson-screen', 'review-screen'])
    assert.ok(existsSync(`src/screens/learn/${name}.js`), name);
});

test('lesson files hold data only', () => {
  for (const [file, text] of files('content/learn')) {
    if (file.endsWith('index.js')) continue;
    assert.deepEqual(imports(text), [], file);
    assert.doesNotMatch(text, /function|=>|import/, file);
  }
});

// The site is public: no place on the maker's computer, and nothing about how the
// computer players were trained, may be in what visitors read.
test('published files tell nothing personal and do not explain how it was made', () => {
  const readme = readFileSync('README.md', 'utf8');
  assert.doesNotMatch(readme, /neural|network|trained|learned from|engine|\b[A-Za-z]:(\\|\/(?!\/))/i);
  const sources = [...files('src'), ...files('content'), ...files('tools'), ...files('themes')];
  assert.ok(sources.length > 100);
  for (const [file, text] of [['README.md', readme], ['index.html', readFileSync('index.html', 'utf8')], ...sources]) {
    assert.doesNotMatch(text, /Social_data|[A-Za-z]:\\[A-Za-z]|\/Users\/|@gmail|obsidian|scratchpad/i, file);
  }
});
