import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, squareName } from '../../src/engine/index.js';
import { planMotion } from '../../src/board/motion.js';

const square = name => (Number(name[1]) - 1) * 8 + (name.charCodeAt(0) - 97);

// Plays the moves; returns the boards before and after the last one.
function last(moves, fen) {
  const game = fen ? new Game(fen) : new Game();
  let before;
  let move;
  for (const text of moves) {
    before = game.position.board.slice();
    move = { from: square(text.slice(0, 2)), to: square(text.slice(2, 4)) };
    assert.ok(game.play({
      from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4]?.toUpperCase(),
    }), text);
  }
  return { before, after: game.position.board.slice(), move, game };
}
const plan = (moves, fen) => {
  const { before, after, move } = last(moves, fen);
  return planMotion(before, after, move);
};
const simple = result => ({
  moves: result.moves.map(m => squareName(m.from) + squareName(m.to) + m.piece + m.arrives),
  captured: result.captured && squareName(result.captured.square) + result.captured.piece,
});

test('a quiet move moves one piece', () => {
  assert.deepEqual(simple(plan(['g1f3'])), { moves: ['g1f3NN'], captured: null });
});

test('a capture names the piece that leaves', () => {
  assert.deepEqual(simple(plan(['e2e4', 'd7d5', 'e4d5'])),
    { moves: ['e4d5PP'], captured: 'd5p' });
});

test('en passant takes the pawn beside the square', () => {
  assert.deepEqual(simple(plan(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'])),
    { moves: ['e5d6PP'], captured: 'd5p' });
});

test('castling moves the rook too, on both sides', () => {
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  assert.deepEqual(simple(plan(['e1g1'], fen)).moves, ['e1g1KK', 'h1f1RR']);
  assert.deepEqual(simple(plan(['e1g1', 'e8c8'], fen)).moves, ['e8c8kk', 'a8d8rr']);
});

test('promotion arrives as the new piece, with or without a capture', () => {
  assert.deepEqual(simple(plan(['a7a8q'], '7k/P7/8/8/8/8/8/7K w - - 0 1')),
    { moves: ['a7a8PQ'], captured: null });
  assert.deepEqual(simple(plan(['a7b8n'], '1r5k/P7/8/8/8/8/8/7K w - - 0 1')),
    { moves: ['a7b8PN'], captured: 'b8r' });
});

test('nothing is animated unless the board really changed by that one move', () => {
  const { before, after, move, game } = last(['e2e4', 'e7e5', 'g1f3']);
  assert.equal(planMotion(before, after, null), null);
  assert.equal(planMotion(after, after, move), null);
  // Undo: the board goes back and the earlier move is reported.
  game.undo();
  const previous = game.history().at(-1);
  assert.equal(planMotion(after, game.position.board, previous), null);
  // A new game, and a board that jumped two moves ahead.
  assert.equal(planMotion(after, new Game().position.board, null), null);
  assert.equal(planMotion(new Game().position.board, after, move), null);
});
