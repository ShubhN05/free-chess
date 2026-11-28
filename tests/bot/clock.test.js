import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen, legalMoves } from '../../src/engine/index.js';
import { search } from '../../src/bot/search.js';

// Boards crowded with queens make the look at captures enormous.
const CROWDED = [
  'qqqqkqqq/qqqqq3/8/8/8/8/QQQQQ3/QQQQKQQQ w - - 0 1',
  'rnbqkbnr/qqqqqqqq/8/8/8/8/QQQQQQQQ/RNBQKBNR w - - 0 1',
];

test('the time limit is kept even in the first depth', { timeout: 60000 }, () => {
  for (const fen of CROWDED) {
    const position = parseFen(fen);
    const started = performance.now();
    const result = search(position, { depth: 64, quiet: true, drawAware: true, timeMs: 200 });
    const spent = performance.now() - started;
    assert.ok(spent < 3000, `${fen}: ${Math.round(spent)} ms`);
    assert.ok(legalMoves(position).some(m => m.from === result.move.from && m.to === result.move.to));
  }
});
