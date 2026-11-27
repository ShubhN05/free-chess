import test from 'node:test';
import assert from 'node:assert/strict';
import { START_FEN, squareIndex } from '../../src/engine/index.js';
import { createTry } from '../../src/learn/goals.js';

const t = (goal, fen, extra) => createTry({ goal, fen, say: 's', ...extra }, { random: () => 0 });
const at = (g, square) => g.position().board[squareIndex(square)];

test('stars: collect them with legal moves', () => {
  const g = t('stars', '8/8/8/8/8/8/8/R7 w - -', { piece: 'a1', stars: ['a8', 'h8'] });
  assert.equal(g.move('a1b2').reason, 'illegal');
  assert.ok(g.move('a1a8').ok); assert.deepEqual(g.remaining, ['h8']);
  assert.ok(g.move('a8h8').ok); assert.equal(g.done(), true);
});

test('stars: only the lesson piece moves, and it keeps the move', () => {
  const g = t('stars', '8/8/8/8/8/8/8/RN6 w - -', { piece: 'b1', stars: ['d5'] });
  assert.deepEqual(g.movesFrom('a1'), []);
  assert.equal(g.move('a1a2').reason, 'illegal');
  assert.ok(g.move('b1c3').ok);
  assert.equal(g.position().turn, 'w');
  assert.ok(g.movesFrom('c3').includes('c3d5'));
});

test('stars: a guarded square is refused and nothing moves', () => {
  const g = t('stars', '8/8/8/8/1p6/8/8/R7 w - -', { piece: 'a1', stars: ['a8'] });
  const result = g.move('a1a3');
  assert.deepEqual([result.reason, result.guard], ['guarded', 'p']);
  assert.equal(at(g, 'a1'), 'R');
  assert.equal(g.wrong, 1);
});

test('stars: an unguarded piece may be taken, a guarded one may not', () => {
  const free = t('stars', '8/8/8/8/8/p7/8/R7 w - -', { piece: 'a1', stars: ['a3'] });
  assert.ok(free.move('a1a3').ok && free.done());
  const held = t('stars', '8/8/8/8/1p6/p7/8/R7 w - -', { piece: 'a1', stars: ['a3'] });
  assert.equal(held.move('a1a3').reason, 'guarded');
});

test('stars: the way found avoids guarded squares', () => {
  // The pawn on a4 is in the way and guarded by b5, so the rook must go round.
  const g = t('stars', '8/8/8/1p6/p7/8/8/R7 w - -', { piece: 'a1', stars: ['a8'] });
  const path = g.solve();
  assert.ok(path.length > 1, path.join(' '));
  for (const move of path) assert.ok(g.move(move).ok, move);
  assert.equal(g.done(), true);
});

test('stars: a pawn collects them in an order it can manage', () => {
  const g = t('stars', '8/8/8/8/8/8/4P3/8 w - -', { piece: 'e2', stars: ['e5', 'e4'] });
  for (const move of g.solve()) assert.ok(g.move(move).ok, move);
  assert.equal(g.done(), true);
});

test('make the move', () => {
  const g = t('move', '4k3/8/8/8/8/8/4q3/4K3 w - -', { accept: ['e1e2'] });
  assert.equal(g.move('e1d1').ok, false);
  assert.deepEqual(g.solve(), ['e1e2']);
  assert.ok(g.move('e1e2').ok && g.done());
});

test('make the move: a legal move that is not asked for is "not it"', () => {
  const g = t('move', '4k3/8/8/8/8/8/4P3/4K3 w - -', { accept: ['e2e4'] });
  assert.equal(g.move('e2e3').reason, 'not-it');
  assert.equal(g.move('e2e5').reason, 'illegal');
  assert.equal(g.wrong, 2);
});

test('the chosen promotion piece is part of the move', () => {
  const g = t('move', '8/P3k3/8/8/8/8/8/4K3 w - -', { accept: ['a7a8n'] });
  assert.ok(g.movesFrom('a7').includes('a7a8q'));
  assert.equal(g.move('a7a8q').reason, 'not-it');
  assert.equal(g.move('a7a8').reason, 'illegal');
  assert.ok(g.move('a7a8n').ok && g.done());
});

test('mate in one: every mating move counts', () => {
  const fen = '6k1/5ppp/8/8/8/8/8/RR4K1 w - -';
  for (const m of ['a1a8', 'b1b8']) {
    const g = t('mate', fen, { moves: 1 }); assert.ok(g.move(m).ok && g.done(), m);
  }
  assert.equal(t('mate', fen, { moves: 1 }).move('a1a7').ok, false);
});

test('mate in two: replies are played and any mate finishes', () => {
  const g = t('mate', 'k7/8/2K5/8/8/8/8/7R w - -', { moves: 2 });
  const [first] = g.solve();
  const r = g.move(first); assert.ok(r.ok && r.reply && r.after);
  const [second] = g.solve(); assert.ok(g.move(second).ok && g.done());
});

test('mate in two: a quicker mate is right, a slow move is not', () => {
  const fen = '6k1/5ppp/8/8/8/8/8/RR4K1 w - -';
  const quick = t('mate', fen, { moves: 2 });
  assert.ok(quick.move('a1a8').ok && quick.done());
  const slow = t('mate', 'k7/8/2K5/8/8/8/8/7R w - -', { moves: 2 });
  assert.equal(slow.move('c6d5').reason, 'not-it');
  assert.equal(slow.position().turn, 'w');
});

test('mate in two: stalemating the opponent is wrong', () => {
  const g = t('mate', 'k7/8/2K5/8/8/8/8/1Q6 w - -', { moves: 2 });
  assert.equal(g.move('b1b6').ok, false);
});

test('play the line', () => {
  const g = t('line', START_FEN, { line: ['e2e4', 'e7e5', 'g1f3'], side: 'w' });
  assert.equal(g.move('d2d4').ok, false);
  assert.equal(g.move('e2e4').reply, 'e7e5');
  assert.ok(g.move('g1f3').ok && g.done());
});

test('play the line as Black: White moves first by itself', () => {
  const g = t('line', START_FEN, { line: ['e2e4', 'e7e5'], side: 'b' });
  assert.equal(g.position().turn, 'b');
  assert.equal(at(g, 'e4'), 'P');
  assert.ok(g.move('e7e5').ok && g.done());
  g.reset();
  assert.equal(g.position().turn, 'b');
});

test('tap squares', () => {
  const g = t('tap', '8/8/8/8/8/8/8/8 w - -', { squares: ['e4', 'a1'] });
  assert.equal(g.tap('e5').ok, false);
  g.tap('e4'); g.tap('a1'); assert.equal(g.done(), true);
});

test('hints point at the next step', () => {
  assert.deepEqual(t('move', '4k3/8/8/8/8/8/4P3/4K3 w - -', { accept: ['e2e4'] }).hint(),
    { from: 'e2', to: 'e4' });
  assert.deepEqual(t('tap', '8/8/8/8/8/8/8/8 w - -', { squares: ['e4'] }).hint(), { square: 'e4' });
});

test('reset and nothing after done', () => {
  const g = t('tap', '8/8/8/8/8/8/8/8 w - -', { squares: ['e4'] });
  g.tap('e4'); assert.equal(g.tap('e4').ok, false); assert.equal(g.hint(), null);
  g.reset(); assert.deepEqual([g.done(), g.wrong], [false, 0]);
});
