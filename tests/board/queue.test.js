import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, squareName } from '../../src/engine/index.js';
import { createMotionQueue } from '../../src/board/queue.js';

const tick = () => new Promise(resolve => setImmediate(resolve));

// A player whose animations end only when the test says so.
function setup() {
  const drawn = [];
  const played = [];
  const queue = createMotionQueue({
    draw: board => drawn.push(board.slice()),
    play(job) {
      const entry = { job, cancelled: false };
      const done = new Promise(resolve => { entry.end = resolve; });
      played.push(entry);
      return { done, cancel: () => { entry.cancelled = true; } };
    },
  });
  const game = new Game();
  const start = game.position.board.slice();
  queue.push(start, null);
  const play = (from, to, options) => {
    assert.ok(game.play({ from: squareName(from), to: squareName(to) }));
    const board = game.position.board.slice();
    queue.push(board, { from, to }, options);
    return board;
  };
  return { queue, drawn, played, start, play };
}

test('a position without a move is drawn at once', () => {
  const { drawn, played, start } = setup();
  assert.deepEqual(drawn, [start]);
  assert.equal(played.length, 0);
});

test('while a move plays, the mover is off the board; then it lands', async () => {
  const { queue, drawn, played, play } = setup();
  const after = play(12, 28);
  assert.equal(played.length, 1);
  assert.equal(drawn.at(-1)[12], null);
  assert.equal(drawn.at(-1)[28], null);
  assert.deepEqual(queue.latest(), after);
  played[0].end();
  await tick();
  assert.deepEqual(drawn.at(-1), after);
});

test('the reply waits for the first move to finish', async () => {
  const { drawn, played, play } = setup();
  play(12, 28);
  const reply = play(52, 36);
  assert.equal(played.length, 1);
  played[0].end();
  await tick();
  assert.equal(played.length, 2);
  assert.equal(drawn.at(-1)[52], null);
  played[1].end();
  await tick();
  assert.deepEqual(drawn.at(-1), reply);
});

test('finishing jumps to the newest position and stops the animation', async () => {
  const { queue, drawn, played, play } = setup();
  play(12, 28);
  const reply = play(52, 36);
  queue.finish();
  assert.equal(played[0].cancelled, true);
  assert.deepEqual(drawn.at(-1), reply);
  played[0].end();
  await tick();
  assert.equal(played.length, 1, 'nothing queued starts later');
});

test('the same position again does not disturb a running move', () => {
  const { queue, drawn, played, play } = setup();
  const after = play(12, 28);
  const count = drawn.length;
  queue.push(after, { from: 12, to: 28 });
  assert.equal(played[0].cancelled, false);
  assert.equal(drawn.length, count + 1);
  assert.equal(drawn.at(-1)[28], null);
});

test('switched off, moves are drawn at once', () => {
  const { drawn, played, play } = setup();
  const after = play(12, 28, { animate: false });
  assert.equal(played.length, 0);
  assert.deepEqual(drawn.at(-1), after);
});

test('a dragged piece that takes nothing needs no animation', () => {
  const { drawn, played, play } = setup();
  const after = play(12, 28, { dragged: true });
  assert.equal(played.length, 0);
  assert.deepEqual(drawn.at(-1), after);
});

test('a dragged capture still shows the hit, without the journey', () => {
  const { played, play } = setup();
  play(12, 28, { animate: false });
  play(51, 35, { animate: false });
  play(28, 35, { dragged: true });
  assert.equal(played[0].job.dragged, true);
  assert.ok(played[0].job.plan.captured);
});

test('settled waits for every queued move', async () => {
  const { queue, played, play } = setup();
  let settled = false;
  await queue.settled();
  play(12, 28);
  play(52, 36);
  queue.settled().then(() => { settled = true; });
  played[0].end();
  await tick();
  assert.equal(settled, false);
  played[1].end();
  await tick();
  assert.equal(settled, true);
});

test('a player that fails leaves the board correct', async () => {
  const drawn = [];
  const queue = createMotionQueue({
    draw: board => drawn.push(board.slice()),
    play() { throw new Error('no animation here'); },
  });
  const game = new Game();
  queue.push(game.position.board.slice(), null);
  game.play({ from: 'e2', to: 'e4' });
  queue.push(game.position.board.slice(), { from: 12, to: 28 });
  await tick();
  assert.deepEqual(drawn.at(-1), game.position.board);
});
