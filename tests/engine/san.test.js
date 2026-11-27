import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, squareIndex, legalMoves, toSan,
} from '../../src/engine/index.js';

const san = (fen, from, to, promotion) => {
  const p = parseFen(fen);
  return toSan(p, legalMoves(p, squareIndex(from)).find(m =>
    m.to === squareIndex(to) && (!promotion || m.promotion === promotion)));
};

test('move names', () => {
  assert.equal(san(START_FEN, 'g1', 'f3'), 'Nf3');
  assert.equal(san(START_FEN, 'e2', 'e4'), 'e4');
  assert.equal(san('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -', 'e1', 'g1'), 'O-O');
  assert.equal(san('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -', 'e1', 'c1'), 'O-O-O');
  assert.equal(san('8/P6k/8/8/8/8/8/K7 w - -', 'a7', 'a8', 'Q'), 'a8=Q');
  assert.equal(san('k7/8/1K6/8/8/8/8/7R w - -', 'h1', 'h8'), 'Rh8#');
  assert.equal(san('4k3/8/8/8/8/8/8/R3K3 w - -', 'a1', 'a8'), 'Ra8+');
  assert.equal(san('8/8/8/8/3Pp3/8/8/k3K3 b - d3', 'e4', 'd3'), 'exd3');
});

test('two pieces that can reach one square', () => {
  assert.equal(san('4k3/8/8/8/8/5N2/8/1N2K3 w - -', 'b1', 'd2'), 'Nbd2');
  assert.equal(san('4k3/8/8/R7/8/8/8/R3K3 w - -', 'a1', 'a3'), 'R1a3');
  assert.equal(san('1k6/8/8/8/4Q2Q/8/K7/7Q w - -', 'h4', 'e1'), 'Qh4e1');
  assert.equal(san('4k3/1b6/8/8/8/5N2/8/1N5K w - -', 'b1', 'd2'), 'Nd2'); // f3 is pinned
});
