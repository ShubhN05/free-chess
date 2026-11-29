// Games with a clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, squareIndex } from '../../src/engine/index.js';
import {
  TIME_CHOICES, controlFor, cleanCustom, newClockState, cleanClockState,
} from '../../src/shared/time-controls.js';
import { createClock } from '../../src/screens/play/clock.js';
import { createPlayController } from '../../src/screens/play/controller.js';
import { createStore } from '../../src/shared/storage.js';
import { clockText, resultText } from '../../src/screens/play/view-model.js';
import { chooseMove, timeFor } from '../../src/bot/choose.js';
import { createBotClient } from '../../src/bot/client.js';
import { createPonderer, aheadFor } from '../../src/bot/ponder.js';
import words from '../../content/play.js';
import { seeded, run } from '../helpers.js';

const sq = squareIndex;
const taps = (c, moves) => moves.split(' ').forEach((m) => {
  c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2)));
});

function time() {
  let at = 1000;
  return { now: () => at, pass: ms => { at += ms; } };
}

const memory = () => {
  const values = {};
  return {
    values,
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
    removeItem: (key) => { delete values[key]; },
  };
};

test('the standard time controls, with no timer first, and a custom one', () => {
  assert.deepEqual(TIME_CHOICES, ['none', '1+0', '3+2', '5+0', '10+0', '15+10', '90+30', 'custom']);
  assert.equal(controlFor({ choice: 'none' }), null);
  assert.deepEqual(controlFor({ choice: '3+2' }), { minutes: 3, increment: 2 });
  assert.deepEqual(controlFor({ choice: '90+30' }), { minutes: 90, increment: 30 });
  assert.deepEqual(controlFor({ choice: 'custom', minutes: 25, increment: 5 }), { minutes: 25, increment: 5 });
  assert.equal(controlFor({ choice: 'something else' }), null);
  assert.deepEqual(Object.keys(words.setup.times), TIME_CHOICES);
});

test('custom numbers are kept within sensible limits', () => {
  assert.deepEqual(cleanCustom({ minutes: '25', increment: '5' }), { minutes: 25, increment: 5 });
  assert.deepEqual(cleanCustom({ minutes: 0, increment: -3 }), { minutes: 1, increment: 0 });
  assert.deepEqual(cleanCustom({ minutes: 999, increment: 999 }), { minutes: 180, increment: 60 });
  assert.deepEqual(cleanCustom({ minutes: 2.7, increment: 1.2 }), { minutes: 3, increment: 1 });
  for (const bad of [undefined, {}, { minutes: 'abc', increment: null }, { minutes: '', increment: '' }]) {
    assert.deepEqual(cleanCustom(bad), { minutes: 10, increment: 0 });
  }
});

test('a clock runs for one side at a time and adds seconds after a move', () => {
  const t = time();
  const clock = createClock(newClockState({ minutes: 1, increment: 2 }), t.now);
  t.pass(30000);
  assert.deepEqual([clock.left('w'), clock.left('b'), clock.running()], [60000, 60000, null]);
  clock.press('w'); // the first move starts the other clock
  assert.deepEqual([clock.left('w'), clock.running()], [62000, 'b']);
  t.pass(5000);
  assert.deepEqual([clock.left('w'), clock.left('b')], [62000, 55000]);
  clock.press('b');
  t.pass(1000);
  assert.deepEqual([clock.left('w'), clock.left('b'), clock.running()], [61000, 57000, 'w']);
  clock.stop();
  t.pass(100000);
  assert.deepEqual([clock.left('w'), clock.running(), clock.expired()], [61000, null, null]);
  assert.deepEqual(clock.state(), { minutes: 1, increment: 2, w: 61000, b: 57000 });
  clock.start('w');
  t.pass(70000);
  assert.deepEqual([clock.left('w'), clock.expired()], [0, 'w']);
});

test('running out of time loses, unless the other side could never mate', () => {
  const game = new Game();
  assert.equal(game.timeOut('w').result, 'b');
  assert.equal(game.status().reason, 'timeout');
  const bare = new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
  assert.deepEqual([bare.timeOut('w').result, bare.status().reason], ['draw', 'timeout']);
  assert.throws(() => new Game().timeOut('x'));
  const again = Game.fromJSON(game.toJSON());
  assert.deepEqual([again.status().result, again.status().reason], ['b', 'timeout']);
  assert.match(resultText(game.status(), 'w', { type: 'friend' }), /White ran out of time\. Black wins\./);
  assert.match(resultText(bare.status(), 'w', { type: 'friend' }), /time ran out/i);
  assert.match(resultText(game.status(), 'w', { type: 'computer', human: 'w' }), /^The computer wins\./);
});

function timed(extra = {}, control = { minutes: 1, increment: 0 }) {
  const t = time();
  const clock = createClock(newClockState(control), t.now);
  const game = extra.game ?? new Game(extra.fen);
  let changes = 0;
  const c = createPlayController({ ...extra, game, clock, onChange: () => { changes += 1; } });
  return {
    c, t, clock, changes: () => changes,
  };
}

test('moves press the clock, and a timed game has no undo', () => {
  const { c, t, clock } = timed();
  assert.equal(c.view().clock.running, null);
  t.pass(9000);
  taps(c, 'e2e4');
  assert.equal(clock.running(), 'b');
  t.pass(4000);
  assert.deepEqual([c.view().clock.w, c.view().clock.b], [60000, 56000]);
  assert.equal(c.view().canUndo, false);
  c.undo();
  assert.equal(c.game.history().length, 1);
  c.resign(); c.answer(true);
  assert.equal(clock.running(), null);
  c.undo();
  assert.equal(c.game.status().over, true);
  // Without a clock nothing changes.
  const plain = createPlayController({ game: new Game() });
  taps(plain, 'e2e4');
  assert.deepEqual([plain.view().clock, plain.view().canUndo], [null, true]);
});

test('the flag falls once, even with a question on the screen', () => {
  const { c, t, changes } = timed();
  taps(c, 'e2e4');
  c.offerDraw();
  t.pass(61000);
  const before = changes();
  assert.equal(c.tick(), true);
  assert.deepEqual([c.view().status.result, c.view().status.reason, c.view().pending], ['w', 'timeout', null]);
  assert.equal(changes(), before + 1);
  assert.equal(c.tick(), false);
  c.answer(true);
  assert.equal(c.view().status.reason, 'timeout');
});

test('a move made after the time has gone does not count', () => {
  const { c, t } = timed();
  taps(c, 'e2e4');
  t.pass(60001);
  taps(c, 'e7e5');
  assert.deepEqual([c.game.history().length, c.view().status.reason, c.view().status.result], [1, 'timeout', 'w']);
});

test('a promotion chosen too late does not count', () => {
  const t = time();
  const clock = createClock(newClockState({ minutes: 1, increment: 0 }), t.now);
  const game = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  clock.start('w');
  const c = createPlayController({ game, clock });
  taps(c, 'a7a8');
  t.pass(70000);
  c.answer('Q');
  assert.equal(c.game.history().length, 0);
  assert.equal(c.view().status.reason, 'timeout');
});

test('a restored game goes on from its saved time', () => {
  const t = time();
  const game = new Game();
  run(game, 'e2e4');
  const clock = createClock({ minutes: 3, increment: 2, w: 100000, b: 50000 }, t.now);
  const c = createPlayController({ game, clock });
  assert.equal(clock.running(), 'b');
  t.pass(2000);
  assert.deepEqual([c.view().clock.w, c.view().clock.b], [100000, 48000]);
  c.destroy();
  assert.equal(clock.running(), null);
});

test('the computer is told its time, and loses if it runs out', async () => {
  const asked = [];
  let reply = null;
  const bot = {
    think: (save, level, left) => new Promise((resolve) => { asked.push(left); reply = resolve; }),
    cancel() {},
  };
  const { c, t } = timed({ mode: { type: 'computer', level: 'master', human: 'w' }, bot }, { minutes: 1, increment: 1 });
  taps(c, 'e2e4');
  assert.deepEqual(asked, [{ left: 60000, increment: 1000 }]);
  t.pass(61000);
  reply({ type: 'move', move: { from: 'e7', to: 'e5' } });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual([c.game.history().length, c.view().status.result, c.view().status.reason], [1, 'w', 'timeout']);
});

test('the computer thinks for a small share of what it has left', () => {
  assert.equal(timeFor(3000, undefined), 3000);
  assert.equal(timeFor(3000, { left: 5400000, increment: 30000 }), 3000);
  assert.equal(timeFor(3000, { left: 60000, increment: 0 }), 2400);
  assert.equal(timeFor(2000, { left: 60000, increment: 0 }), 2000);
  assert.equal(timeFor(3000, { left: 2000, increment: 0 }), 80);
  assert.ok(timeFor(3000, { left: 400, increment: 10000 }) <= 100);
  assert.equal(timeFor(3000, { left: 0, increment: 0 }), 10);
  for (const bad of [{ left: NaN }, { left: -5, increment: 'x' }, {}]) {
    const ms = timeFor(3000, bad);
    assert.ok(ms >= 10 && ms <= 3000, `${ms}`);
  }
});

test('in a one minute game every level answers fast enough', () => {
  for (const level of ['easy', 'medium', 'hard', 'master']) {
    const game = new Game();
    run(game, 'a2a4 h7h5');
    const started = performance.now();
    const answer = chooseMove(game, level, { random: seeded(3), clock: { left: 3000, increment: 0 } });
    assert.ok(performance.now() - started < 1200, level);
    assert.ok(game.play(answer.move), level);
  }
});

test('the pause before a reply shrinks when the computer is short of time', async () => {
  const pauses = [];
  const sent = [];
  const worker = {
    postMessage(data) { sent.push(data); queueMicrotask(() => this.onmessage({ data: { id: data.id, answer: 'a' } })); },
    terminate() {},
  };
  const client = createBotClient({ createWorker: () => worker, pause: async (ms) => { pauses.push(ms); } });
  await client.think('save', 'master', { left: 4000, increment: 0 });
  await client.think('save', 'master');
  assert.equal(sent[0].clock.left, 4000);
  assert.ok(pauses[0] <= 50, `${pauses[0]}`);
  assert.ok(pauses[1] > 400, `${pauses[1]}`);
});

test('the clock is saved with the game, and odd saves are made safe', () => {
  const backend = memory();
  const store = createStore(backend);
  const game = new Game();
  run(game, 'e2e4');
  const clock = { minutes: 3, increment: 2, w: 170000, b: 180000 };
  store.saveGame({ id: 'a', game, mode: { type: 'friend' }, clock });
  assert.deepEqual(store.loadGame().clock, clock);
  // Only the game being shown may have its time written.
  store.saveClock('other', { ...clock, w: 1 });
  assert.equal(store.loadGame().clock.w, 170000);
  store.saveClock('a', { ...clock, w: 160000 });
  assert.equal(store.loadGame().clock.w, 160000);
  store.clearGame();
  store.saveClock('a', clock);
  assert.equal(store.loadGame(), null);
  store.saveGame({ id: 'b', game, mode: { type: 'friend' } });
  assert.equal(store.loadGame().clock, null);

  assert.equal(cleanClockState(null), null);
  assert.equal(cleanClockState({ minutes: 'x', increment: 0, w: 1, b: 1 }), null);
  assert.equal(cleanClockState({ minutes: 500, increment: 0, w: 1, b: 1 }), null);
  for (const w of [-1, NaN, Infinity, 'soon', 1e12, undefined]) {
    assert.deepEqual(cleanClockState({ minutes: 5, increment: 0, w, b: 1000 }),
      { minutes: 5, increment: 0, w: 300000, b: 300000 }, String(w));
  }
  assert.equal(cleanClockState({ minutes: 5, increment: 0, w: 0, b: 1000 }).w, 0);
});

test('the clock choice is remembered', () => {
  const backend = memory();
  const store = createStore(backend);
  assert.deepEqual(store.loadTime(), { choice: 'none', minutes: 10, increment: 0 });
  store.saveTime({ choice: 'custom', minutes: 25, increment: 5 });
  assert.deepEqual(store.loadTime(), { choice: 'custom', minutes: 25, increment: 5 });
  backend.values['freechess.time'] = '{"choice":"forever","minutes":-4}';
  assert.deepEqual(store.loadTime(), { choice: 'none', minutes: 1, increment: 0 });
  backend.values['freechess.time'] = 'not json';
  assert.equal(store.loadTime().choice, 'none');
});

test('time on the clock is written plainly', () => {
  assert.equal(clockText(5400000), '1:30:00');
  assert.equal(clockText(600000), '10:00');
  assert.equal(clockText(599001), '10:00');
  assert.equal(clockText(61000), '1:01');
  assert.equal(clockText(20000), '0:20');
  assert.equal(clockText(19840), '0:19.9');
  assert.equal(clockText(50), '0:00.1');
  assert.equal(clockText(0), '0:00.0');
});

test('the README tells players about the clock', () => {
  assert.match(readFileSync('README.md', 'utf8'), /clock/i);
});

// Waiting for a turn of thinking ahead would come off the computer's own clock.
test('with a clock the computer thinks ahead only in short turns, and not when nearly out', () => {
  assert.deepEqual(aheadFor(undefined), { longestSlice: 250 });
  assert.deepEqual(aheadFor({ left: 60000, increment: 0 }), { longestSlice: 50 });
  assert.equal(aheadFor({ left: 14000, increment: 0 }), null);
  assert.equal(aheadFor({ increment: 0 }), null);
  const waiting = [];
  const slices = [];
  const ahead = createPonderer({
    step: (game, ms) => { slices.push(ms); return true; }, wait: fn => waiting.push(fn), longest: 500,
  });
  ahead.start('x', { longestSlice: 50 });
  while (waiting.length) waiting.shift()();
  assert.ok(slices.length >= 8 && slices.every(ms => ms <= 50), slices.join());
});
