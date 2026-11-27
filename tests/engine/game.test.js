import test from 'node:test';
import assert from 'node:assert/strict';
import { toFen } from '../../src/engine/fen.js';
import { Game } from '../../src/engine/game.js';
import { run } from '../helpers.js';

const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';

test('checkmate', () => {
  const g = new Game(); run(g, 'f2f3 e7e5 g2g4 d8h4');
  assert.deepEqual(g.status(), { over: true, result: 'b', reason: 'checkmate', check: true });
});

test('stalemate and dead position from a starting text', () => {
  assert.equal(new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status().reason, 'stalemate');
  assert.equal(new Game('4k3/8/8/8/8/8/8/4K3 w - - 0 1').status().reason, 'dead-position');
});

test('an open game', () => {
  const g = new Game();
  assert.deepEqual(g.status(), { over: false, result: null, reason: null, check: false });
  assert.equal(g.legalMoves().length, 20);
  assert.equal(g.legalMoves('g1').length, 2);
  assert.equal(g.legalMoves('zz').length, 0);
  assert.equal(g.undo(), false);
});

test('a capture that leaves bare kings ends the game', () => {
  const g = new Game('4k3/8/8/8/8/8/3r4/4K3 w - - 0 1'); run(g, 'e1d2');
  assert.equal(g.status().reason, 'dead-position');
});

test('promotion waits for a choice', () => {
  const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(g.needsPromotion('a7', 'a8'), true);
  assert.equal(g.needsPromotion('a1', 'a2'), false);
  assert.equal(g.play({ from: 'a7', to: 'a8' }), null);
  assert.equal(toFen(g.position), '8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(g.play({ from: 'a7', to: 'a8', promotion: 'K' }), null);
  assert.equal(new Game().play({ from: 'e2', to: 'e4', promotion: 'Q' }), null);
  assert.equal(g.play({ from: 'a7', to: 'a8', promotion: 'N' }).promotion, 'N');
});

test('nonsense input is refused', () => {
  const g = new Game();
  for (const [from, to] of [['i9', 'a1'], ['e2', 'e2'], ['e4', 'e5'], ['e7', 'e5']])
    assert.equal(g.play({ from, to }), null);
  assert.equal(g.play(), null);
  assert.equal(g.play(null), null);
  assert.equal(g.history().length, 0);
});

test('outside code cannot change the history', () => {
  const g = new Game(); run(g, 'e2e4');
  g.history().pop();
  assert.equal(g.history().length, 1);
});

test('nothing moves after the end', () => {
  const g = new Game(); g.resign('w');
  assert.equal(g.play({ from: 'e2', to: 'e4' }), null);
  assert.equal(g.legalMoves().length, 0);
  assert.equal(g.agreeDraw().reason, 'resignation');
  assert.equal(g.undo(), true);
  assert.equal(g.status().over, false);
});

test('agreed draw', () => {
  const g = new Game();
  assert.deepEqual(g.agreeDraw(), { over: true, result: 'draw', reason: 'agreement', check: false });
});

test('resigning needs a real colour', () => {
  assert.throws(() => new Game().resign('white'), Error);
});

test('resigning against a lone king is a draw', () => {
  const g = new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
  assert.equal(g.resign('w').result, 'draw');
  g.undo();
  assert.equal(g.resign('b').result, 'w');
});

test('fivefold is automatic, threefold is not', () => {
  const g = new Game(); run(g, SHUFFLE + ' ' + SHUFFLE);
  assert.equal(g.repetitions(), 3);
  assert.equal(g.status().over, false);
  run(g, SHUFFLE + ' ' + SHUFFLE);
  assert.equal(g.status().reason, 'fivefold');
});

test('undo restores repetition count', () => {
  const g = new Game(); run(g, SHUFFLE);
  assert.equal(g.repetitions(), 2);
  g.undo();
  assert.equal(g.repetitions(), 1);
});

test('lost castling right makes a different position', () => {
  const g = new Game('4k3/8/8/8/8/8/8/4K2R w K - 0 1');
  run(g, 'h1g1 e8d8 g1h1 d8e8');
  assert.equal(g.repetitions(), 1);
});

test('75 moves, and checkmate wins over it', () => {
  const fen = 'k7/8/1K6/8/8/8/8/7R w - - 149 100';
  const a = new Game(fen); run(a, 'h1h2');
  assert.equal(a.status().reason, 'seventyfive');
  const b = new Game(fen); run(b, 'h1h8');
  assert.deepEqual([b.status().reason, b.status().result], ['checkmate', 'w']);
});
