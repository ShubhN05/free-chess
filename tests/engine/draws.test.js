import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen } from '../../src/engine/fen.js';
import { positionKey } from '../../src/engine/repetition.js';
import { isDeadPosition, canPossiblyMate } from '../../src/engine/dead.js';

const dead = f => isDeadPosition(parseFen(f));
const key = f => positionKey(parseFen(f));

test('dead positions', () => {
  for (const f of ['8/8/4k3/8/8/4K3/8/8 w - -', '8/8/4k3/8/8/4K3/8/5B2 w - -',
    '8/8/4k3/8/8/4K3/8/6N1 w - -', '8/8/4k3/8/8/3BK3/8/5B2 w - -',
    '2b5/8/4k3/8/8/4K3/8/5B2 w - -', '4k3/8/8/p1p1p1p1/P1P1P1P1/8/8/4K3 w - -'])
    assert.equal(dead(f), true, f);
});

test('mate still possible', () => {
  for (const f of ['5b2/8/4k3/8/8/4K3/8/5B2 w - -', '6n1/8/4k3/8/8/4K3/8/6N1 w - -',
    '8/8/4k3/8/8/4K3/8/5NN1 w - -', '8/8/4k3/8/8/4K3/8/7R w - -',
    '8/8/4k3/8/8/4K3/4P3/8 w - -',
    '4k3/8/8/p1p5/P1P5/8/8/4K3 w - -',            // king can walk round
    '4k3/8/8/1pp5/1PP5/8/8/4K3 w - -',            // pawn capture available
    '4k3/8/8/p1p1p1p1/P1P1P1P1/8/8/2B1K3 w - -',  // bishop present
    '4k3/8/8/p1p1p1p1/P1P1P1P1/8/7P/4K3 w - -',   // free pawn
    '8/8/8/8/8/8/8/8 w - -', '8/8/8/8/3N4/8/8/8 w - -']) // lesson boards
    assert.equal(dead(f), false, f);
});

test('a king behind the pawn wall can capture from behind', () => {
  assert.equal(dead('4k3/1K6/8/p1p1p1p1/P1P1P1P1/8/8/8 w - -'), false);
  assert.equal(dead('4k3/8/1K6/p1p1p1p1/P1P1P1P1/8/8/8 w - -'), false);
});

test('who can still mate', () => {
  const can = (f, c) => canPossiblyMate(parseFen(f), c);
  assert.equal(can('4k3/8/8/8/8/8/4P3/4K3 w - -', 'b'), false);
  assert.equal(can('4k3/8/8/8/8/8/4P3/4K3 w - -', 'w'), true);
  assert.equal(can('3qk3/8/8/8/8/8/8/4K1N1 w - -', 'w'), false);
  assert.equal(can('3rk3/8/8/8/8/8/8/4K1N1 w - -', 'w'), true);
  assert.equal(can('3rk3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
  assert.equal(can('3qk3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
  assert.equal(can('3nk3/8/8/8/8/8/8/4KB2 w - -', 'w'), true);
  assert.equal(can('4k3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
  assert.equal(can('4k3/8/8/8/8/8/8/4K1N1 w - -', 'w'), false);
  assert.equal(can('2b1k3/8/8/8/8/8/8/4KB2 w - -', 'w'), false); // bishops share a colour
  assert.equal(can('5bk1/8/8/8/8/8/8/4KB2 w - -', 'w'), true);   // opposite colours
  assert.equal(can('4k3/8/8/8/8/8/8/3NKN2 w - -', 'w'), true);
});

test('en passant counts only when legal', () => {
  const pinned = '8/8/8/8/k2Pp2Q/8/8/4K3 b - ';
  assert.equal(key(pinned + 'd3'), key(pinned + '-'));
  const free = '8/8/8/8/3Pp3/8/8/k3K3 b - ';
  assert.notEqual(key(free + 'd3'), key(free + '-'));
  const alone = '8/8/8/8/3P4/8/8/k3K3 b - ';
  assert.equal(key(alone + 'd3'), key(alone + '-'));
});

test('turn and castling change the key, counters do not', () => {
  assert.notEqual(key('4k3/8/8/8/8/8/8/4K2R w K -'), key('4k3/8/8/8/8/8/8/4K2R b K -'));
  assert.notEqual(key('4k3/8/8/8/8/8/8/4K2R w K -'), key('4k3/8/8/8/8/8/8/4K2R w - -'));
  assert.equal(key('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), key('4k3/8/8/8/8/8/8/4K2R w K - 30 40'));
});
