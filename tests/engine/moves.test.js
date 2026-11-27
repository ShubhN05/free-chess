import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex } from '../../src/engine/squares.js';
import { START_FEN, parseFen, toFen } from '../../src/engine/fen.js';
import { legalMoves, applyMove, inCheck } from '../../src/engine/moves.js';
import { play } from '../helpers.js';

test('en passant that exposes the king is illegal', () => {
  const p = parseFen('8/8/8/8/k2Pp2Q/8/8/4K3 b - d3 0 1');
  assert.ok(!legalMoves(p).some(m => m.flag === 'enpassant'));
});

test('en passant removes the passed pawn', () => {
  const after = play('8/8/8/8/3Pp3/8/8/k3K3 b - d3 0 1', 'e4d3');
  assert.equal(after.board[squareIndex('d4')], null);
  assert.equal(after.board[squareIndex('d3')], 'p');
});

test('capturing a rook removes its castling right', () => {
  assert.equal(play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'a1a8').castling, 'Kk');
});

test('castling moves the rook too', () => {
  const after = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1');
  assert.equal(after.board[squareIndex('f1')], 'R');
  assert.equal(after.board[squareIndex('h1')], null);
  assert.equal(after.castling, 'kq');
  const long = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1c1');
  assert.equal(long.board[squareIndex('d1')], 'R');
  assert.equal(long.board[squareIndex('a1')], null);
});

test('promotion places the chosen piece', () => {
  const p = parseFen('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  const knight = legalMoves(p, squareIndex('a7')).find(m => m.promotion === 'N');
  assert.equal(applyMove(p, knight).board[squareIndex('a8')], 'N');
});

test('counters, turn and en passant square', () => {
  const a = play(START_FEN, 'e2e4');
  assert.equal(toFen(a), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  const b = play(toFen(a), 'g8f6');
  assert.deepEqual([b.turn, b.halfmove, b.fullmove, b.ep], ['w', 1, 2, null]);
});

test('position is not mutated', () => {
  const p = parseFen(START_FEN);
  applyMove(p, legalMoves(p)[0]);
  assert.equal(toFen(p), START_FEN);
});

test('check detection and kingless lessons', () => {
  assert.equal(inCheck(parseFen('4k3/8/8/8/8/8/8/r3K3 w - -')), true);
  assert.equal(inCheck(parseFen(START_FEN)), false);
  const lesson = parseFen('8/8/8/8/3N4/8/8/8 w - -');
  assert.equal(inCheck(lesson), false);
  assert.equal(legalMoves(lesson, squareIndex('d4')).length, 8);
});

test('a pinned piece cannot leave the line', () => {
  const p = parseFen('4k3/1b6/8/8/8/5N2/8/7K w - -');
  assert.equal(legalMoves(p, squareIndex('f3')).length, 0);
});
