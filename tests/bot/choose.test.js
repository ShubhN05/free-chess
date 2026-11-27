import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { chooseMove } from '../../src/bot/choose.js';
import { LEVELS, CLAIM_LIMIT } from '../../src/bot/levels.js';
import { run, seeded } from '../helpers.js';

const QUEEN = '7k/8/8/8/8/8/Q7/K7 w - - 0 1';
const LOOP = 'a2b2 h8g8 b2a2 g8h8';
const SEVEN = 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1';
const fast = () => ({ random: seeded(1), overrides: { timeMs: 500 } });

test('the three levels', () => {
  assert.deepEqual([LEVELS.easy.depth, LEVELS.medium.depth, LEVELS.hard.timeMs, LEVELS.hint.timeMs],
    [1, 3, 2000, 1000]);
  assert.equal(CLAIM_LIMIT, 150);
});

test('medium and hard find mate in one', () => {
  for (const level of ['medium', 'hard'])
    assert.deepEqual(chooseMove(new Game('k7/8/1K6/8/8/8/8/7R w - - 0 1'), level, fast()).move,
      { from: 'h1', to: 'h8' });
});

test('does not repeat or claim when far ahead', () => {
  for (const moves of [LOOP, `${LOOP} ${LOOP}`]) {
    const g = new Game(QUEEN); run(g, moves);
    const answer = chooseMove(g, 'medium', fast());
    assert.equal(answer.type, 'move');
    assert.ok(g.play(answer.move));
    assert.equal(g.repetitions(), 1);
  }
});

test('claims a level draw, now or with a move', () => {
  const g = new Game(); run(g, SEVEN);
  assert.deepEqual(chooseMove(g, 'medium', fast()), { type: 'claim', move: { from: 'f6', to: 'g8' } });
  run(g, 'f6g8');
  for (const level of ['easy', 'medium', 'hard'])
    assert.deepEqual(chooseMove(g, level, { random: () => 0.9, overrides: { timeMs: 300 } }),
      { type: 'claim', move: null });
  assert.equal(chooseMove(g, 'hint', fast()).type, 'move');
});

test('a computer a rook ahead does not claim the fifty-move draw', () => {
  for (const clock of [99, 100, 120]) {
    for (const level of ['easy', 'medium', 'hard']) {
      const g = new Game(`7k/8/8/8/8/8/8/KR6 w - - ${clock} 80`);
      const answer = chooseMove(g, level, { random: () => 0.9, overrides: { timeMs: 300 } });
      assert.equal(answer.type, 'move', `${level} at ${clock}`);
    }
  }
});

test('the side that is a rook behind does claim it', () => {
  const g = new Game('7k/8/8/8/8/8/8/KR6 b - - 100 80');
  assert.deepEqual(chooseMove(g, 'medium', fast()), { type: 'claim', move: null });
});

test('the game is left unchanged, and a finished game gets no answer', () => {
  const g = new Game(); chooseMove(g, 'easy', fast());
  assert.equal(g.history().length, 0);
  g.resign('w');
  assert.equal(chooseMove(g, 'hard', fast()), null);
});

test('an unknown level is an error', () => {
  assert.throws(() => chooseMove(new Game(), 'god'), Error);
});

test('promotion answers keep the chosen piece', () => {
  const seen = new Set();
  for (let n = 0; n < 60; n++) {
    const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    const answer = chooseMove(g, 'easy', { random: seeded(n) });
    assert.ok(g.play(answer.move), JSON.stringify(answer.move));
    if (answer.move.promotion) seen.add(answer.move.promotion);
  }
  assert.ok(seen.size > 1, 'random mistakes include other promotion pieces');
});

test('many games with no illegal move', () => {
  const levels = ['easy', 'medium', 'hard'];
  for (let n = 0; n < 6; n++) {
    const g = new Game(); const random = seeded(n);
    for (let ply = 0; ply < 800 && !g.status().over; ply++) {
      const answer = chooseMove(g, levels[(n + ply) % 3], { random, overrides: { depth: 1, timeMs: 30 } });
      const done = answer.type === 'move' ? g.play(answer.move) : g.claimDraw(answer.move ?? undefined);
      assert.ok(done, `game ${n} ply ${ply}`);
    }
    assert.equal(g.status().over, true, `game ${n} finishes`);
  }
});

// A computer that is ahead keeps playing past the fifty-move limit, so it must
// still play sensibly there (found by the testing agents).
const ROOK_UP = '8/6R1/5k2/8/4K3/8/8/8 w - -';

test('past the fifty-move limit a winning computer does not give away its rook', () => {
  for (const level of ['medium', 'hard']) {
    for (const clock of [99, 100, 120]) {
      for (let seed = 0; seed < 20; seed++) {
        const g = new Game(`${ROOK_UP} ${clock} 51`);
        const answer = chooseMove(g, level, { random: seeded(seed), overrides: { depth: 2, timeMs: 300 } });
        assert.equal(answer.type, 'move');
        g.play(answer.move);
        assert.ok(!g.legalMoves().some(m => m.captured === 'R'),
          `${level} at ${clock}, seed ${seed}: ${JSON.stringify(answer.move)}`);
      }
    }
  }
});

test('past the limit it prefers a move that restarts the count', () => {
  for (let seed = 0; seed < 10; seed++) {
    const g = new Game('8/6R1/5k2/8/4K3/8/P7/8 w - - 100 51');
    const answer = chooseMove(g, 'medium', { random: seeded(seed), overrides: { timeMs: 500 } });
    assert.equal(answer.move.from, 'a2', `seed ${seed}: ${JSON.stringify(answer.move)}`);
  }
});

test('past the limit it still gives mate', () => {
  const g = new Game('k7/8/1K6/8/8/8/8/7R w - - 120 80');
  assert.deepEqual(chooseMove(g, 'medium', fast()).move, { from: 'h1', to: 'h8' });
});
