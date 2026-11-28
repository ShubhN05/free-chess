import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen } from '../../src/engine/index.js';
import { search } from '../../src/bot/search.js';
import { createTable } from '../../src/bot/table.js';

const run = fen => {
  const table = createTable();
  search(parseFen(fen), { depth: 3, quiet: true, drawAware: true, timeMs: 5000, table });
  return table.size();
};

test('scores shaped by the fifty-move limit are not remembered', () => {
  assert.ok(run('7k/8/8/8/8/8/Q7/K7 w - - 0 1') > 0);
  assert.equal(run('7k/8/8/8/8/8/Q7/K7 w - - 90 80'), 0);
});
