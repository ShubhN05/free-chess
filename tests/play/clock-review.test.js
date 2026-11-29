// Findings of the second reviewer on timed games, pinned so they stay fixed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, squareIndex } from '../../src/engine/index.js';
import { createPlayController } from '../../src/screens/play/controller.js';
import { createClock } from '../../src/screens/play/clock.js';
import { newClockState } from '../../src/shared/time-controls.js';
import { createRestorer } from '../../src/bot/restore.js';
import { createBotClient } from '../../src/bot/client.js';
import { run } from '../helpers.js';

const sq = squareIndex;
const taps = (c, moves) => moves.split(' ').forEach((m) => {
  c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2)));
});
const soon = () => new Promise(resolve => setTimeout(resolve, 5));

function against(control = { minutes: 1, increment: 0 }) {
  let at = 0;
  const asked = [];
  let cancelled = 0;
  const bot = {
    think: (save, level) => new Promise((resolve) => { asked.push({ level, resolve }); }),
    cancel: () => { cancelled += 1; },
  };
  const clock = control ? createClock(newClockState(control), () => at) : null;
  const c = createPlayController({
    game: new Game(), mode: { type: 'computer', level: 'master', human: 'w' }, bot, clock,
  });
  return {
    c, asked, pass: (ms) => { at += ms; }, cancelled: () => cancelled,
  };
}

test('asking to resign on the computer\'s turn does not stop it thinking while its clock runs', async () => {
  const {
    c, asked, cancelled,
  } = against();
  taps(c, 'e2e4');
  c.resign();
  assert.equal(cancelled(), 0);
  asked[0].resolve({ type: 'move', move: { from: 'e7', to: 'e5' } });
  await soon();
  assert.equal(c.game.history().length, 2, 'it moves behind the question');
  assert.deepEqual(c.view().pending, { type: 'resign', color: 'w' });
  c.answer(false);
  assert.deepEqual([c.view().status.over, asked.length], [false, 1]);
  c.resign();
  c.answer(true);
  assert.equal(c.view().status.reason, 'resignation');
});

test('a question is dropped when the computer ends the game behind it', async () => {
  const { c, asked } = against();
  taps(c, 'f2f3');
  asked[0].resolve({ type: 'move', move: { from: 'e7', to: 'e5' } });
  await soon();
  taps(c, 'g2g4');
  c.resign();
  asked[1].resolve({ type: 'move', move: { from: 'd8', to: 'h4' } });
  await soon();
  assert.deepEqual([c.view().status.reason, c.view().pending], ['checkmate', null]);
});

test('without a clock, asking to resign still stops the computer until the answer', () => {
  const { c, asked, cancelled } = against(null);
  taps(c, 'e2e4');
  c.resign();
  assert.equal(cancelled(), 1);
  c.answer(false);
  assert.equal(asked.length, 2);
});

test('only the side to move can run out of time', () => {
  let at = 0;
  const game = new Game();
  run(game, 'e2e4');
  const clock = createClock({
    minutes: 1, increment: 0, w: 0, b: 30000,
  }, () => at);
  const c = createPlayController({ game, clock });
  assert.equal(c.view().status.over, false);
  taps(c, 'e7e5');
  assert.equal(c.tick(), true);
  assert.deepEqual([c.view().status.reason, c.view().status.result], ['timeout', 'b']);
});

test('a saved time-out result must be one that could happen', () => {
  const game = new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
  const save = result => ({ ...game.toJSON(), ending: { result, reason: 'timeout' } });
  assert.equal(Game.fromJSON(save('w')).status().result, 'w');
  assert.equal(Game.fromJSON(save('draw')).status().result, 'draw');
  assert.throws(() => Game.fromJSON(save('b')), /ending/); // a bare king cannot win
  const full = { ...new Game().toJSON(), ending: { result: 'draw', reason: 'timeout' } };
  assert.throws(() => Game.fromJSON(full), /ending/);
});

// Replaying a long game for every question would come off the computer's clock.
test('the computer keeps its game and plays only the new moves', () => {
  const restore = createRestorer();
  const real = new Game();
  run(real, 'e2e4 e7e5 g1f3');
  const first = restore(real.toJSON());
  assert.deepEqual(first.toJSON(), real.toJSON());
  run(real, 'b8c6 f1b5');
  assert.equal(restore(real.toJSON()), first, 'the same game, carried on');
  assert.deepEqual(first.toJSON(), real.toJSON());
  real.undo(); real.undo();
  run(real, 'g8f6');
  assert.equal(restore(real.toJSON()), first, 'moves taken back are taken back');
  assert.deepEqual(first.toJSON(), real.toJSON());
  assert.deepEqual(first.positionKeys(), real.positionKeys());
  // A move it made while thinking ahead, which the real game never saw.
  first.play({ from: 'd2', to: 'd4' });
  run(real, 'd2d3');
  assert.deepEqual(restore(real.toJSON()).toJSON(), real.toJSON());
  // Another game, a finished game and a damaged one.
  const other = new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
  assert.deepEqual(restore(other.toJSON()).toJSON(), other.toJSON());
  other.resign('w');
  assert.deepEqual(restore(other.toJSON()).toJSON(), other.toJSON());
  other.undo();
  assert.deepEqual(restore(other.toJSON()).toJSON(), other.toJSON());
  assert.throws(() => restore({ ...real.toJSON(), moves: ['e2e5'] }));
  assert.deepEqual(restore(real.toJSON()).toJSON(), real.toJSON());
});

test('a game lists the positions it has been in', () => {
  const game = new Game();
  run(game, 'g1f3 g8f6 f3g1 f6g8');
  assert.equal(game.positionKeys().size, 4);
});

const workers = () => {
  const made = [];
  return {
    made,
    create: () => {
      const w = {
        sent: [], ended: false,
        postMessage: m => w.sent.push(m),
        terminate: () => { w.ended = true; },
      };
      made.push(w);
      return w;
    },
  };
};

test('stopping a hint leaves the computer\'s own memory alone', () => {
  const w = workers();
  const c = createBotClient({ createWorker: w.create, minDelay: 0 });
  c.think({}, 'master');
  w.made[0].onmessage({ data: { id: w.made[0].sent[0].id, answer: 'a' } });
  c.think({}, 'hint');
  c.cancel(); // the player moved before the hint came
  c.think({}, 'master');
  assert.equal(w.made.length, 2);
  assert.deepEqual([w.made[0].ended, w.made[1].ended], [false, true]);
  assert.deepEqual(w.made[0].sent.map(m => m.level), ['master', 'master']);
  c.destroy();
  assert.equal(w.made[0].ended, true);
});

test('in a hidden page the computer does not wait before replying', async () => {
  const pauses = [];
  const w = workers();
  let away = true;
  const c = createBotClient({
    createWorker: w.create, hidden: () => away, pause: async (ms) => { pauses.push(ms); },
  });
  for (const hidden of [true, false]) {
    away = hidden;
    const reply = c.think({}, 'master');
    const { id } = w.made[0].sent.at(-1);
    w.made[0].onmessage({ data: { id, answer: 'a' } });
    assert.equal(await reply, 'a');
  }
  assert.equal(pauses.length, 1);
});
