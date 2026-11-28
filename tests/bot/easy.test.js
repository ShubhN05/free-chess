import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { chooseMove } from '../../src/bot/choose.js';
import { seeded } from '../helpers.js';

const easy = (fen, seed) => {
  const game = new Game(fen);
  const answer = chooseMove(game, 'easy', { random: seeded(seed), overrides: { timeMs: 200 } });
  assert.equal(answer.type, 'move');
  assert.ok(game.play(answer.move), JSON.stringify(answer.move));
  return { game, answer };
};

test('Easy, far ahead, never stalemates', () => {
  for (let seed = 0; seed < 150; seed++) {
    const { game, answer } = easy('7k/8/6K1/8/8/8/5Q2/8 w - - 0 1', seed);
    assert.notEqual(game.status().reason, 'stalemate', `seed ${seed}: ${JSON.stringify(answer.move)}`);
  }
});

test('Easy does not throw its queen away', () => {
  for (const fen of [
    '4k3/3p4/2p5/8/8/8/8/3QK3 w - - 0 1', // Qxd7 loses the queen for a pawn
    '4k3/pppppppp/8/8/8/8/8/3QK3 w - - 0 1',
  ]) {
    for (let seed = 0; seed < 100; seed++) {
      const { game, answer } = easy(fen, seed);
      assert.ok(!game.legalMoves().some(m => m.captured === 'Q'),
        `seed ${seed}: ${JSON.stringify(answer.move)}`);
    }
  }
});

test('Easy still makes small mistakes', () => {
  // A rook can be taken for free; Easy does not always see it.
  const missed = Array.from({ length: 100 }, (_, seed) =>
    easy('4k3/8/8/3r4/8/8/8/3RK3 w - - 0 1', seed).answer.move.to !== 'd5').filter(Boolean).length;
  assert.ok(missed > 10 && missed < 80, String(missed));
});

test('Easy still moves when every move is bad', () => {
  // Only the queen can move, and it can be taken wherever it goes next to the king.
  easy('k7/8/8/8/8/8/1r6/K1Q5 w - - 0 1', 3);
  easy('7k/7p/8/8/8/2n5/8/K7 w - - 0 1', 3);
});
