import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { run } from '../helpers.js';

const SEVEN = 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1';
const reload = g => Game.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));

test('undo first reverses a resignation, then a move', () => {
  const g = new Game(); run(g, 'e2e4'); g.resign('b');
  assert.equal(g.undo(), true);
  assert.deepEqual([g.status().over, g.history().length], [false, 1]);
  g.undo();
  assert.equal(g.history().length, 0);
});

test('undo of an agreed draw keeps the moves', () => {
  const g = new Game(); run(g, 'e2e4'); g.agreeDraw(); g.undo();
  assert.deepEqual([g.status().over, g.history().length], [false, 1]);
});

test('undo of checkmate removes the mating move', () => {
  const g = new Game(); run(g, 'f2f3 e7e5 g2g4 d8h4'); g.undo();
  assert.deepEqual([g.status().over, g.history().length], [false, 3]);
});

test('undo of a claim made with a move takes back both', () => {
  const g = new Game(); run(g, SEVEN); g.claimDraw({ from: 'f6', to: 'g8' });
  assert.deepEqual(Object.keys(g.status()), ['over', 'result', 'reason', 'check']);
  for (const game of [reload(g), g]) {
    assert.equal(game.undo(), true);
    assert.deepEqual([game.status().over, game.history().length, game.position.turn], [false, 7, 'b']);
    assert.equal(game.claimOptions().moves.length, 1);
  }
});

test('undo of a claim made now keeps the moves', () => {
  const g = new Game(); run(g, SEVEN + ' f6g8'); g.claimDraw();
  for (const game of [reload(g), g]) {
    game.undo();
    assert.deepEqual([game.history().length, game.claimOptions().now], [8, 'threefold']);
  }
});

test('a wrong claim-with-move mark is refused', () => {
  const empty = new Game().toJSON();
  const g = new Game(); run(g, SEVEN); g.claimDraw({ from: 'f6', to: 'g8' });
  for (const bad of [
    { ...empty, ending: { result: 'draw', reason: 'agreement', withMove: true } },
    { ...g.toJSON(), ending: { result: 'draw', reason: 'threefold', withMove: 'yes' } },
  ]) assert.throws(() => Game.fromJSON(bad), Error);
});
