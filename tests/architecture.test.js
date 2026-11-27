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
