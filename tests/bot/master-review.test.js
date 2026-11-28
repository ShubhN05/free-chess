// Findings of the second reviewer on the Master level, pinned so they stay fixed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Game, parseFen, applyMove, legalMoves, squareName,
} from '../../src/engine/index.js';
import { chooseMove } from '../../src/bot/choose.js';
import { createMaster } from '../../src/bot/master/search.js';
import { evaluate } from '../../src/bot/master/evaluate.js';
import { fromEngine } from '../../src/bot/master/position.js';
import { seeded } from '../helpers.js';

const named = m => squareName(m.from) + squareName(m.to);

test('at the fifty-move point Master keeps its pieces', () => {
  for (const clock of [99, 100, 130]) {
    for (let seed = 1; seed <= 8; seed += 1) {
      const position = parseFen(`8/8/8/2k5/8/2N5/8/4KB2 w - - ${clock} 90`);
      const { move } = createMaster().search(position, { timeMs: 60, random: seeded(seed) });
      const after = applyMove(position, move);
      const lost = legalMoves(after).some(reply => reply.captured);
      assert.equal(lost, false, `clock ${clock}, seed ${seed}: ${named(move)}`);
    }
  }
});

test('even a board crowded with queens is answered in good time', () => {
  for (const fen of [
    'rnbqkbnr/qqqqqqqq/8/8/8/8/QQQQQQQQ/RNBQKBNR w KQkq - 0 1',
    '7Q/PPPPPP1P/k7/8/8/K7/pp1pppp1/2r4b w - - 0 1',
  ]) {
    const position = parseFen(fen);
    const started = performance.now();
    const found = createMaster().search(position, { timeMs: 100, random: seeded(1) });
    const took = performance.now() - started;
    assert.ok(took < 2000, `${Math.round(took)} ms`);
    assert.ok(found.move, fen);
  }
});

test('very many pieces of one colour do not stop Master', () => {
  for (const fen of [
    'kr6/pp6/8/NNNNNNNN/NNNNNNNN/NNNNNNNN/NNNNNNNN/NNNNNNNK b - - 0 1',
    'kr6/pp6/8/NNNNNNNN/NNNNNNNN/NNNNNNNN/NNNNNNNN/NNNNNNNK w - - 0 1',
    '4k3/8/PPPPPPPP/PPPPPPPP/PPPPPPPP/8/8/4K3 w - - 0 1',
  ]) {
    const game = new Game(fen);
    if (game.status().over) continue;
    const answer = chooseMove(game, 'master', { random: seeded(2), overrides: { timeMs: 100 } });
    assert.ok(game.play(answer.move), fen);
  }
});

test('every move is kept even when there are more than 256', () => {
  const fen = 'knQQQQQQ/ppQ4Q/QQ5Q/Q6Q/Q6Q/Q6Q/Q6Q/QQQQQQQK w - - 0 1';
  const position = parseFen(fen);
  const expected = legalMoves(position).length;
  assert.ok(expected > 256, `${expected}`);
  const moves = fromEngine(position).legal();
  assert.equal(moves.length, expected);
  assert.ok(moves.every(move => Number.isInteger(move) && move > 0));
  assert.ok(createMaster().search(position, { timeMs: 100, random: seeded(3) }).move);
});

test('the wrong bishop with an edge pawn is judged a draw, the right one is not', () => {
  const score = fen => evaluate(fromEngine(parseFen(fen)));
  assert.ok(Math.abs(score('7k/8/8/8/8/8/7P/1B2K3 w - - 0 1')) < 100);
  assert.ok(Math.abs(score('k7/8/8/8/8/8/P7/2B1K3 w - - 0 1')) < 100);
  assert.ok(score('7k/8/8/8/8/8/7P/2B1K3 w - - 0 1') > 250, 'the right colour');
  assert.ok(score('2k5/8/8/8/8/8/7P/1B2K3 w - - 0 1') > 250, 'the king is far from the corner');
});
