import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, squareName, legalMoves, applyMove, positionKey,
} from '../../src/engine/index.js';
import { evaluate } from '../../src/bot/evaluate.js';
import { search, MATE } from '../../src/bot/search.js';

const options = { depth: 3, quiet: true, drawAware: true, timeMs: 5000, random: () => 0.5 };
const best = (fen, extra) => {
  const r = search(parseFen(fen), { ...options, ...extra });
  return squareName(r.move.from) + squareName(r.move.to);
};

test('evaluation is balanced and mirrored', () => {
  assert.equal(evaluate(parseFen(START_FEN)), 0);
  assert.equal(evaluate(parseFen('4k3/8/8/8/8/8/3P4/4K3 w - -')),
    evaluate(parseFen('4k3/3p4/8/8/8/8/8/4K3 b - -')));
  assert.ok(evaluate(parseFen('4k3/8/8/8/8/8/8/Q3K3 w - -')) > 800);
  assert.ok(evaluate(parseFen('4k3/8/8/8/8/8/8/Q3K3 b - -')) < -800);
});

test('finds a mate in one', () => {
  assert.equal(best('k7/8/1K6/8/8/8/8/7R w - -'), 'h1h8');
  assert.equal(best('6k1/5ppp/8/8/8/8/8/R5K1 w - -'), 'a1a8');
  assert.equal(best('r5k1/8/8/8/8/8/5PPP/6K1 b - -'), 'a8a1');
  assert.equal(search(parseFen('k7/8/1K6/8/8/8/8/7R w - -'), options).score, MATE - 1);
});

test('takes a free queen and leaves a defended pawn', () => {
  assert.equal(best('4k3/8/8/3q4/8/8/8/3RK3 w - -'), 'd1d5');
  assert.notEqual(best('4k3/8/2p5/3p4/8/8/8/3QK3 w - -', { depth: 1 }), 'd1d5');
});

test('sees that it is being mated', () => {
  // Black's only move is answered by mate.
  const r = search(parseFen('k7/8/1K6/8/8/8/8/6R1 b - -'), { ...options, depth: 2 });
  assert.equal(r.score, -MATE + 2);
});

test('a repeated position counts as a draw', () => {
  const winning = parseFen('7k/8/8/8/8/8/Q7/K7 w - - 8 20');
  assert.ok(search(winning, options).score > 800);
  // Pretend every position White can reach has already happened.
  const seen = new Set(legalMoves(winning).map(m => positionKey(applyMove(winning, m))));
  assert.equal(search(winning, { ...options, depth: 1, seen }).score, 0);
  assert.ok(search(winning, { ...options, depth: 1, seen, drawAware: false }).score > 800);
});

test('the fifty-move limit counts as a draw', () => {
  const due = parseFen('7k/8/8/8/8/8/Q7/K7 w - - 99 80');
  const r = search(due, { ...options, depth: 1 });
  assert.ok(Math.abs(r.score) < 10 || r.score > MATE - 100, String(r.score));
});

test('a legal move even when time runs out at once', () => {
  let time = 0;
  const r = search(parseFen(START_FEN),
    { depth: 64, quiet: true, drawAware: true, timeMs: 1, now: () => (time += 1000) });
  assert.equal(r.depth, 1);
  assert.ok(legalMoves(parseFen(START_FEN)).some(m => m.from === r.move.from && m.to === r.move.to));
});

test('no move when the game is over', () => {
  assert.equal(search(parseFen('7k/5Q2/6K1/8/8/8/8/8 b - -'), { depth: 2, timeMs: 100 }), null);
});
