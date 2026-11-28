import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import home from '../content/home.js';
import words from '../content/themes.js';
import { THEMES } from '../themes/index.js';
import { routeName } from '../src/shared/router.js';

test('the home card opens the Themes page', () => {
  const card = home.cards.find(item => item.name === 'Themes');
  assert.equal(card.route, 'themes');
  assert.equal(routeName('#/themes'), 'themes');
  assert.match(readFileSync('src/app.js', 'utf8'), /themes: themesScreen/);
});

test('every card on the home page now leads somewhere', () => {
  assert.ok(home.cards.every(card => card.route));
});

test('the page describes the classic board and every world', () => {
  assert.equal(words.classic.name, 'Classic');
  for (const id of THEMES.worlds) assert.ok(words.worlds[id], id);
});

test('the Themes page has its styles', () => {
  assert.match(readFileSync('index.html', 'utf8'), /styles\/themes\.css/);
  assert.ok(existsSync('styles/themes.css'));
});
