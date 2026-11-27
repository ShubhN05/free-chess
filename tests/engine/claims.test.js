import test from 'node:test';
import assert from 'node:assert/strict';
import { squareName } from '../../src/engine/squares.js';
import { Game } from '../../src/engine/game.js';
import { run } from '../helpers.js';

const names = moves => moves.map(m => squareName(m.from) + squareName(m.to));

test('claim with the next move, then now', () => {
  const g = new Game(); run(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  const o = g.claimOptions();
  assert.equal(o.now, null);
  assert.deepEqual(names(o.moves), ['f6g8']);
  assert.equal(g.claimDraw(), null);
  assert.equal(g.claimDraw({ from: 'e7', to: 'e5' }), null);
  assert.equal(g.history().length, 7);
  assert.equal(g.claimDraw({ from: 'f6', to: 'g8' }).reason, 'threefold');
  assert.equal(g.history().length, 8);
  g.undo();
  assert.equal(g.status().over, false);
  assert.equal(g.repetitions(), 2);
  run(g, 'f6g8');
  assert.equal(g.claimOptions().now, 'threefold');
  assert.equal(g.claimDraw().result, 'draw');
  assert.deepEqual(g.claimOptions(), { now: null, moves: [] });
  assert.equal(g.claimDraw(), null);
  g.undo();
  assert.equal(g.status().over, false);
});

test('nothing to claim in a new game', () => {
  assert.deepEqual(new Game().claimOptions(), { now: null, moves: [] });
});

test('fifty moves: a mating move cannot be claimed', () => {
  const g = new Game('k7/8/1K6/8/8/8/8/7R w - - 99 80');
  assert.equal(g.claimOptions().now, null);
  const list = names(g.claimOptions().moves);
  assert.ok(list.includes('h1h2'));
  assert.ok(!list.includes('h1h8'));
  assert.equal(g.claimDraw({ from: 'h1', to: 'h2' }).reason, 'fifty');
  assert.equal(new Game('k7/8/1K6/8/8/8/8/7R w - - 100 80').claimOptions().now, 'fifty');
});

test('a pawn move or capture cannot be claimed as fifty', () => {
  const g = new Game('k7/8/2K5/8/8/8/4P3/7R w - - 99 80');
  assert.ok(!names(g.claimOptions().moves).some(m => m.startsWith('e2')));
});
