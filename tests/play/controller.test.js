import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, squareIndex, squareName } from '../../src/engine/index.js';
import { createPlayController } from '../../src/screens/play/controller.js';

const make = (fen, extra) => createPlayController({ game: new Game(fen), ...extra });
const sq = squareIndex;
const taps = (c, moves) => moves.split(' ').forEach(m => {
  c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2)));
});
const targets = c => c.view().targets.map(t => squareName(t.square)).sort();

test('tap a piece, then a target', () => {
  const c = make();
  c.tap(sq('e2'));
  assert.deepEqual(targets(c), ['e3', 'e4']);
  c.tap(sq('e4'));
  assert.equal(c.game.history().length, 1);
  assert.equal(c.view().selected, null);
  assert.deepEqual(c.view().lastMove, { from: sq('e2'), to: sq('e4') });
});

test('captures are marked, and promotion targets appear once', () => {
  const c = make('1r5k/P7/8/8/8/8/8/K7 w - - 0 1');
  c.tap(sq('a7'));
  assert.deepEqual(c.view().targets, [
    { square: sq('a8'), capture: false }, { square: sq('b8'), capture: true },
  ]);
});

test('tapping never forces a move', () => {
  const c = make();
  c.tap(sq('e7')); assert.equal(c.view().selected, null);
  c.tap(sq('e2')); c.tap(sq('e2')); assert.equal(c.view().selected, null);
  c.tap(sq('e2')); c.tap(sq('g1')); assert.equal(c.view().selected, sq('g1'));
  c.tap(sq('e5')); assert.equal(c.view().selected, null);
  assert.equal(c.game.history().length, 0);
});

test('drag and drop', () => {
  const c = make();
  assert.deepEqual([c.canDrag(sq('e2')), c.canDrag(sq('e7')), c.canDrag(sq('e4'))], [true, false, false]);
  c.select(sq('e2')); c.select(sq('e2')); assert.equal(c.view().selected, sq('e2'));
  c.drop(sq('e2'), null); c.drop(sq('e2'), sq('e5'));
  assert.equal(c.game.history().length, 0);
  c.drop(sq('e2'), sq('e4'));
  assert.equal(c.game.history().length, 1);
});

test('promotion waits for a choice; cancelling keeps the turn', () => {
  const c = make('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  taps(c, 'a7a8');
  assert.deepEqual(c.view().pending, { type: 'promotion', color: 'w' });
  assert.equal(c.canDrag(sq('a1')), false);
  c.tap(sq('a1')); c.undo(); c.resign(); c.flip();
  assert.equal(c.view().pending.type, 'promotion');
  assert.equal(c.view().flipped, false);
  c.answer(null);
  assert.deepEqual([c.view().pending, c.view().turn, c.game.history().length], [null, 'w', 0]);
  taps(c, 'a7a8'); c.answer('N'); c.answer('Q');
  assert.equal(c.view().board[sq('a8')], 'N');
  assert.equal(c.game.history().length, 1);
});

test('resigning asks first, and undo reverses it', () => {
  const c = make(); taps(c, 'e2e4');
  c.resign(); assert.deepEqual(c.view().pending, { type: 'resign', color: 'b' });
  c.answer(false); assert.equal(c.view().status.over, false);
  c.resign(); c.answer(true);
  assert.deepEqual([c.view().status.result, c.view().status.reason], ['w', 'resignation']);
  c.tap(sq('e7')); assert.equal(c.view().selected, null);
  assert.equal(c.view().canUndo, true);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length], [false, 1]);
});

test('draw offer', () => {
  const c = make();
  c.offerDraw(); assert.deepEqual(c.view().pending, { type: 'draw-offer', by: 'w' });
  c.offerDraw(); c.answer(false);
  assert.deepEqual([c.view().pending, c.view().status.over], [null, false]);
  c.offerDraw(); c.answer(true);
  assert.equal(c.view().status.reason, 'agreement');
});

test('claim with the next move', () => {
  const c = make(); taps(c, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(c.view().claim, 'available');
  c.claim();
  assert.equal(c.view().claim, 'choosing');
  assert.deepEqual(targets(c), ['f6']);
  c.tap(sq('e7')); assert.equal(c.game.history().length, 7);
  c.tap(sq('f6')); assert.deepEqual(targets(c), ['g8']);
  c.tap(sq('g8'));
  assert.deepEqual(c.view().pending, { type: 'claim', move: { from: sq('f6'), to: sq('g8') } });
  c.answer(false);
  assert.deepEqual([c.view().claim, c.game.history().length], ['available', 7]);
  c.claim(); c.claim(); assert.equal(c.view().claim, 'available');
  c.claim(); c.drop(sq('f6'), sq('g8')); c.answer(true);
  assert.equal(c.view().status.reason, 'threefold');
  c.undo();
  assert.deepEqual([c.game.history().length, c.view().turn], [7, 'b']);
});

test('claim now, and nothing to claim', () => {
  const c = make(); c.claim();
  assert.deepEqual([c.view().claim, c.view().pending], ['none', null]);
  taps(c, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  c.claim(); assert.deepEqual(c.view().pending, { type: 'claim', move: null });
  c.answer(true); assert.equal(c.view().status.reason, 'threefold');
});

test('board orientation', () => {
  const fixed = make(); assert.equal(fixed.view().orientation, 'w');
  fixed.flip(); assert.equal(fixed.view().orientation, 'b');
  taps(fixed, 'e2e4'); assert.equal(fixed.view().orientation, 'b');
  const turning = make(undefined, { autoFlip: true });
  taps(turning, 'e2e4'); assert.equal(turning.view().orientation, 'b');
  turning.flip(); assert.equal(turning.view().orientation, 'w');
  taps(turning, 'e7e5');
  assert.deepEqual([turning.view().orientation, turning.view().flipped], ['w', false]);
  turning.flip(); turning.undo();
  assert.deepEqual([turning.view().orientation, turning.view().flipped], ['b', false]);
});

test('check is marked, changes are reported, destroy stops everything', () => {
  let changes = 0;
  const c = make('4k3/8/8/8/8/8/8/r3K3 w - - 0 1', { onChange: () => changes++ });
  assert.equal(c.view().check, sq('e1'));
  assert.equal(changes, 0);
  c.tap(sq('e1')); assert.equal(changes, 1);
  c.destroy(); c.tap(sq('e2')); c.resign(); c.flip(); c.undo(); c.answer(true);
  assert.deepEqual([changes, c.game.history().length], [1, 0]);
});
