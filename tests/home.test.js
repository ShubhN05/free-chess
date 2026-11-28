import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, readFileSync } from 'node:fs';
import home from '../content/home.js';
import { typeOf } from '../tools/serve.mjs';
import { routeName } from '../src/shared/router.js';

test('the home page offers playing and learning at the top', () => {
  assert.equal(home.playNow, 'Play now');
  assert.equal(home.learnNow, 'Start learning');
  const page = readFileSync('src/screens/home/home.js', 'utf8');
  assert.match(page, /text\.learnNow/);
  assert.notEqual(routeName('#/learn'), 'home');
});

test('the board picture exists, is small and is described', () => {
  const { src, alt, width, height } = home.board;
  const bytes = statSync(src).size;
  assert.ok(bytes < 150000, `${bytes} bytes`);
  assert.match(alt, /chess board/i);
  // The size is given, so the page does not jump while the picture loads.
  const file = readFileSync(src);
  assert.equal(file.toString('latin1', 8, 12), 'WEBP');
  assert.ok(width > 600 && height > 300);
});

test('the test server sends pictures as pictures', () => {
  assert.equal(typeOf('assets/hero-board.webp'), 'image/webp');
  assert.equal(typeOf('a/b.js'), 'text/javascript; charset=utf-8');
  assert.equal(typeOf('secret.env'), undefined);
});

test('every card keeps its own gold chess piece', () => {
  assert.equal(new Set(home.cards.map(card => card.glyph)).size, home.cards.length);
  assert.match(readFileSync('styles/home.css', 'utf8'), /\.card \.glyph[^}]*background-clip: text/);
});
