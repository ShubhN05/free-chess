import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex, squareName, fileOf, rankOf } from '../../src/engine/squares.js';
import { START_FEN, parseFen, toFen } from '../../src/engine/fen.js';

test('square names', () => {
  assert.equal(squareIndex('a1'), 0);
  assert.equal(squareIndex('h8'), 63);
  assert.equal(squareName(28), 'e4');
  assert.equal(squareIndex('i9'), null);
  assert.equal(squareIndex(undefined), null);
  assert.deepEqual([fileOf(28), rankOf(28)], [4, 3]);
});

test('start position round trip', () => {
  const p = parseFen(START_FEN);
  assert.equal(p.board[squareIndex('e1')], 'K');
  assert.equal(p.board[squareIndex('d8')], 'q');
  assert.equal(p.castling, 'KQkq');
  assert.equal(toFen(p), START_FEN);
});

test('en passant square round trip', () => {
  const fen = '4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 12';
  assert.equal(parseFen(fen).ep, squareIndex('d3'));
  assert.equal(toFen(parseFen(fen)), fen);
});

test('four fields and no kings are accepted', () => {
  const p = parseFen('8/8/8/8/3N4/8/8/8 w - -');
  assert.equal(p.halfmove, 0);
  assert.equal(p.fullmove, 1);
});

test('bad text throws', () => {
  for (const bad of ['', 'hello', '8/8/8 w - -', '9/8/8/8/8/8/8/8 w - -',
    'x7/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/8 x - -', '8/8/8/8/8/8/8/8 w - z9',
    '8/8/8/8/8/8/8/8 w ZZ -', '8/8/8/8/8/8/8/8 w - - a 1', '44/8/8/8/8/8/8/7 w - -',
    'k6k/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/K6K w - -',
    'P7/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/p7 b - -', null, 42])
    assert.throws(() => parseFen(bad), Error, String(bad));
});

test('impossible castling letters are dropped', () => {
  assert.equal(parseFen('4k3/8/8/8/8/8/8/4K3 w KQkq -').castling, '');
  assert.equal(parseFen('r3k3/8/8/8/8/8/8/4K2R w KQkq -').castling, 'Kq');
});
