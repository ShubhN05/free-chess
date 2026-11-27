// Problems found by the stage 1 code review.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, parseFen, toFen } from '../../src/engine/index.js';
import { run } from '../helpers.js';

const reload = g => Game.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));

test('outside code cannot change a game through its position', () => {
  const g = new Game();
  assert.throws(() => { g.position.board[12] = null; }, TypeError);
  assert.throws(() => { g.position.turn = 'b'; }, TypeError);
  run(g, 'e2e4');
  assert.throws(() => { g.position.board[28] = null; }, TypeError);
});

test('outside code cannot change a recorded move', () => {
  const g = new Game();
  const played = g.play({ from: 'e2', to: 'e4' });
  assert.throws(() => { played.to = 20; }, TypeError);
  assert.throws(() => { g.history()[0].to = 20; }, TypeError);
  assert.deepEqual(g.toJSON().moves, ['e2e4']);
});

test('a claiming move that stalemates reports stalemate and reloads', () => {
  const g = new Game('k7/8/1K6/8/8/8/8/2Q5 w - - 99 80');
  assert.equal(g.claimDraw({ from: 'c1', to: 'c7' }).reason, 'stalemate');
  assert.deepEqual(reload(g).status(), g.status());
});

test('a claiming move that repeats five times reports fivefold and reloads', () => {
  const g = new Game();
  const shuffle = 'g1f3 g8f6 f3g1 f6g8';
  run(g, [shuffle, shuffle, shuffle, 'g1f3 g8f6 f3g1'].join(' '));
  assert.equal(g.claimDraw({ from: 'f6', to: 'g8' }).reason, 'fivefold');
  assert.deepEqual(reload(g).status(), g.status());
  assert.equal(toFen(reload(g).position), toFen(g.position));
});

test('a position where the king could be captured is refused', () => {
  assert.throws(() => parseFen('4k3/8/8/8/8/8/8/4RK2 w - -'), Error);
  assert.doesNotThrow(() => parseFen('4k3/8/8/8/8/8/8/4RK2 b - -')); // an ordinary check
  assert.doesNotThrow(() => parseFen('4k3/8/8/8/8/8/8/4R3 w - -'));  // lesson board, one king
});

test('an impossible en passant square is refused', () => {
  for (const bad of [
    '7k/8/8/8/8/8/3Pp3/K7 w - e3',      // wrong rank for White to move
    '7k/8/8/8/8/8/8/K7 w - e6',         // no pawn has just moved
    '7k/8/4p3/4p3/8/8/8/K7 w - e6',     // the square itself is occupied
    '7k/4p3/8/4p3/8/8/8/K7 w - e6',     // the starting square is occupied
    '7k/8/8/8/4P3/8/8/K7 w - e3',       // wrong side to move
  ]) assert.throws(() => parseFen(bad), Error, bad);
  assert.doesNotThrow(() => parseFen('7k/8/8/4p3/8/8/8/K7 w - e6'));
  assert.doesNotThrow(() => parseFen('7k/8/8/8/4P3/8/8/K7 b - e3'));
});
