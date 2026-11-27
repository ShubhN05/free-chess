import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex, squareName } from '../../src/engine/squares.js';
import { parseFen } from '../../src/engine/fen.js';
import { isSquareAttacked, findKing } from '../../src/engine/attacks.js';
import { pseudoMoves } from '../../src/engine/pseudo.js';

const movesFrom = (fen, from) => pseudoMoves(parseFen(fen), squareIndex(from));
const targets = (fen, from) => [...new Set(movesFrom(fen, from).map(m => squareName(m.to)))].sort();

test('lone pieces on a lesson board', () => {
  assert.equal(targets('8/8/8/8/3N4/8/8/8 w - -', 'd4').length, 8);
  assert.equal(targets('8/8/8/8/3R4/8/8/8 w - -', 'd4').length, 14);
  assert.equal(targets('8/8/8/8/3B4/8/8/8 w - -', 'd4').length, 13);
  assert.equal(targets('8/8/8/8/3Q4/8/8/8 w - -', 'd4').length, 27);
  assert.equal(targets('8/8/8/8/3K4/8/8/8 w - -', 'd4').length, 8);
  assert.deepEqual(targets('8/8/8/8/8/8/3P4/8 w - -', 'd2'), ['d3', 'd4']);
});

test('moves never wrap round the board edge', () => {
  assert.deepEqual(targets('8/8/8/8/7N/8/8/8 w - -', 'h4'), ['f3', 'f5', 'g2', 'g6']);
  assert.deepEqual(targets('8/8/8/8/7P/8/8/8 w - -', 'h4'), ['h5']);
});

test('pawn blocked and capturing', () => {
  assert.deepEqual(targets('8/8/8/8/8/2pnp3/3P4/8 w - -', 'd2'), ['c3', 'e3']);
});

test('only the side to move has moves', () => {
  assert.equal(movesFrom('8/8/8/8/3n4/8/8/8 w - -', 'd4').length, 0);
  assert.equal(movesFrom('8/8/8/8/3n4/8/8/8 b - -', 'd4').length, 8);
  assert.equal(pseudoMoves(parseFen('4k3/8/8/8/8/8/8/4K3 w - -')).length, 5);
});

test('four promotions', () => {
  const moves = movesFrom('8/P6k/8/8/8/8/8/K7 w - -', 'a7');
  assert.deepEqual(moves.map(m => m.promotion).sort(), ['B', 'N', 'Q', 'R']);
});

test('double step and en passant flags', () => {
  const double = movesFrom('8/8/8/8/8/8/3P4/8 w - -', 'd2').find(m => m.flag === 'double');
  assert.equal(double.to, squareIndex('d4'));
  const ep = movesFrom('8/8/8/8/3Pp3/8/8/k3K3 b - d3', 'e4').find(m => m.flag === 'enpassant');
  assert.equal(ep.to, squareIndex('d3'));
  assert.equal(ep.captured, 'P');
});

test('both castlings when clear', () => {
  const flags = movesFrom('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -', 'e1').map(m => m.flag);
  assert.ok(flags.includes('castle-k'));
  assert.ok(flags.includes('castle-q'));
});

test('no castling through an attacked square', () => {
  const t = targets('5rk1/8/8/8/8/8/8/R3K2R w KQ -', 'e1');
  assert.ok(t.includes('c1'));
  assert.ok(!t.includes('g1'));
});

test('no castling while in check or over a piece', () => {
  assert.ok(!targets('4r1k1/8/8/8/8/8/8/R3K2R w KQ -', 'e1').some(s => s === 'c1' || s === 'g1'));
  assert.ok(!targets('6k1/8/8/8/8/8/8/RN2K3 w Q -', 'e1').includes('c1'));
});

test('attacks and kings', () => {
  const { board } = parseFen('4k3/8/8/8/8/8/3P4/R3K3 w - -');
  assert.equal(isSquareAttacked(board, squareIndex('e3'), 'w'), true);
  assert.equal(isSquareAttacked(board, squareIndex('d3'), 'w'), false);
  assert.equal(isSquareAttacked(board, squareIndex('a8'), 'w'), true);
  assert.equal(isSquareAttacked(board, squareIndex('h1'), 'w'), false); // blocked by the king
  assert.equal(findKing(board, 'b'), squareIndex('e8'));
  assert.equal(findKing(parseFen('8/8/8/8/8/8/8/8 w - -').board, 'w'), null);
});
