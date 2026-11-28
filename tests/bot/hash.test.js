import test from 'node:test';
import assert from 'node:assert/strict';
import { START_FEN, parseFen, legalMoves, applyMove, positionKey } from '../../src/engine/index.js';
import { hashOf, hashOfKey } from '../../src/bot/hash.js';
import { createTable, EXACT, LOWER, UPPER } from '../../src/bot/table.js';
import { MATE } from '../../src/bot/search.js';
import { seeded } from '../helpers.js';

const h = fen => hashOf(parseFen(fen));

test('the same position by another order of moves has the same number', () => {
  const via = moves => moves.reduce((p, uci) => {
    const move = legalMoves(p).find(m => `${m.from}-${m.to}` === uci);
    return applyMove(p, move);
  }, parseFen(START_FEN));
  // Knights out in two orders: g1-f3, g8-f6, b1-c3 and b1-c3, g8-f6, g1-f3.
  assert.equal(hashOf(via(['6-21', '62-45', '1-18'])), hashOf(via(['1-18', '62-45', '6-21'])));
});

test('turn, castling and a possible en passant capture change the number', () => {
  const base = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq -';
  assert.notEqual(h(base), h('r3k2r/8/8/8/8/8/8/R3K2R b KQkq -'));
  assert.notEqual(h(base), h('r3k2r/8/8/8/8/8/8/R3K2R w Qkq -'));
  assert.notEqual(h('4k3/8/8/3pP3/8/8/8/4K3 w - d6'), h('4k3/8/8/3pP3/8/8/8/4K3 w - -'));
  // No pawn can take on d6, so the square makes no difference.
  assert.equal(h('4k3/8/8/3p4/8/8/8/4K3 w - d6'), h('4k3/8/8/3p4/8/8/8/4K3 w - -'));
});

test('a repetition key gives the number of its position', () => {
  const position = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 7');
  assert.equal(hashOfKey(positionKey(position)), hashOf(position));
});

test('different positions in random games get different numbers', () => {
  const seen = new Map();
  for (let game = 0; game < 60; game++) {
    const random = seeded(game);
    let position = parseFen(START_FEN);
    for (let ply = 0; ply < 100; ply++) {
      const key = positionKey(position);
      const number = hashOf(position);
      assert.ok(Number.isSafeInteger(number));
      if (seen.has(number)) assert.equal(seen.get(number), key);
      seen.set(number, key);
      const moves = legalMoves(position);
      if (!moves.length) break;
      position = applyMove(position, moves[Math.floor(random() * moves.length)]);
    }
  }
});

test('the table returns what was stored and knows how sure it is', () => {
  const table = createTable();
  assert.equal(table.read(5, 0), null);
  table.write(5, { depth: 3, score: 40, bound: LOWER, move: 'm', ply: 2 });
  assert.deepEqual(table.read(5, 2), { depth: 3, score: 40, bound: LOWER, move: 'm' });
  table.write(5, { depth: 4, score: -7, bound: EXACT, move: 'n', ply: 0 });
  assert.equal(table.read(5, 0).score, -7);
  assert.deepEqual([EXACT, LOWER, UPPER].length, new Set([EXACT, LOWER, UPPER]).size);
});

test('mate scores are measured from where they are read', () => {
  const table = createTable();
  // Found 3 moves below the root: mate in 5 half-moves from the root.
  table.write(1, { depth: 2, score: MATE - 5, bound: EXACT, move: null, ply: 3 });
  assert.equal(table.read(1, 1).score, MATE - 3);
  table.write(2, { depth: 2, score: -MATE + 5, bound: EXACT, move: null, ply: 3 });
  assert.equal(table.read(2, 1).score, -MATE + 3);
});

test('a full table is emptied rather than growing for ever', () => {
  const table = createTable({ limit: 100 });
  for (let i = 0; i < 1000; i++) table.write(i, { depth: 1, score: 0, bound: EXACT, move: null, ply: 0 });
  assert.ok(table.size() <= 100);
});
