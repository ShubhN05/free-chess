import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('styles/board.css', 'utf8');

// The scene sets its height from its width. A scrollbar that came and went would
// change the width, and the height with it, over and over.
test('a page with a scene keeps its width when it gets a scrollbar', () => {
  assert.match(css, /html:has\(\.scene\)\s*\{[^}]*scrollbar-gutter: stable/);
});

test('the keyboard position shows around a figure on the castle board', () => {
  const rule = /\.scene \.board \.sq:focus-visible\s*\{[^}]*box-shadow: inset/;
  assert.match(css, rule);
  assert.ok(css.search(rule) > css.indexOf('.scene .board .sq.selected'), 'after the other square colours');
});
