// Master thinks while the other player does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { thinkAhead, chooseMove } from '../../src/bot/choose.js';
import { createPonderer } from '../../src/bot/ponder.js';
import { createMaster } from '../../src/bot/master/search.js';
import { createEarlier } from '../../src/bot/master/earlier.js';
import { seeded, run } from '../helpers.js';

// A queue standing in for the browser's timer.
function queue() {
  const waiting = [];
  return {
    wait: fn => waiting.push(fn),
    next: () => waiting.shift()?.(),
    get size() { return waiting.length; },
  };
}

test('thinking ahead goes in short turns and ends after its allowance', () => {
  const timer = queue();
  const slices = [];
  const ahead = createPonderer({
    step: (game, ms) => { slices.push(ms); return true; }, wait: timer.wait, longest: 1000,
  });
  ahead.start('a game');
  assert.deepEqual(slices, [], 'nothing before the answer has been sent');
  while (timer.size) timer.next();
  assert.ok(slices.every(ms => ms <= 250), slices.join());
  const spent = slices.reduce((a, b) => a + b, 0);
  assert.ok(spent >= 1000 && spent < 1250, `${spent}`);
});

test('a new question stops it at once, and a new start forgets the old one', () => {
  const timer = queue();
  const seen = [];
  const ahead = createPonderer({ step: game => { seen.push(game); return true; }, wait: timer.wait });
  ahead.start('first');
  timer.next();
  ahead.stop();
  timer.next();
  assert.deepEqual(seen, ['first']);
  assert.equal(timer.size, 0);
  ahead.start('second');
  ahead.start('third');
  timer.next();
  timer.next();
  assert.deepEqual(seen, ['first', 'third']);
});

test('it stops when there is nothing to think about, or something goes wrong', () => {
  for (const step of [() => false, () => { throw new Error('no'); }]) {
    const timer = queue();
    createPonderer({ step, wait: timer.wait }).start('x');
    timer.next();
    assert.equal(timer.size, 0);
  }
});

test('only Master thinks ahead, and never in a finished game; the game is untouched', () => {
  const game = new Game();
  run(game, 'a2a4 h7h5');
  const before = JSON.stringify(game.toJSON());
  assert.equal(thinkAhead(game, 'hard', { timeMs: 20 }), false);
  assert.equal(thinkAhead(game, 'nonsense', { timeMs: 20 }), false);
  assert.equal(thinkAhead(game, 'master', { timeMs: 20 }), true);
  assert.equal(JSON.stringify(game.toJSON()), before);
  const mate = new Game();
  run(mate, 'f2f3 e7e5 g2g4 d8h4');
  assert.equal(thinkAhead(mate, 'master', { timeMs: 20 }), false);
  const answer = chooseMove(game, 'master', { random: seeded(4), overrides: { timeMs: 50 } });
  assert.ok(game.play(answer.move));
});

test('what was learned ahead of time is used', () => {
  const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5';
  const { position } = new Game(fen);
  let tick = 0;
  const options = () => ({ timeMs: 40, now: () => (tick += 1), random: seeded(8) });
  const cold = createMaster().search(position, options());
  const warm = createMaster();
  for (let i = 0; i < 4; i += 1) warm.search(position, { ...options(), thinkingAhead: true });
  assert.ok(warm.search(position, options()).depth > cold.depth);
});

test('the background worker answers once, then answers the next question quickly', async () => {
  const sent = [];
  let heard = null;
  globalThis.self = { postMessage: message => { sent.push(message); heard?.(); } };
  await import('../../src/bot/worker.js');
  const ask = (id, game, level) => new Promise((resolve) => {
    heard = resolve;
    self.onmessage({ data: { id, save: game.toJSON(), level } });
  });
  const game = new Game();
  run(game, 'a2a4 h7h5');
  await ask(1, game, 'master');
  await new Promise(resolve => setTimeout(resolve, 400)); // it is thinking ahead
  assert.equal(sent.length, 1);
  const started = performance.now();
  await ask(2, game, 'hint'); // a hint also ends the thinking ahead
  assert.ok(performance.now() - started < 2000);
  assert.deepEqual(sent.map(m => m.id), [1, 2]);
  assert.ok(sent.every(m => m.answer?.type === 'move'));
  delete globalThis.self;
});

// Thinking ahead asks many short questions about the same long game.
test('each earlier position is worked out only once', () => {
  let worked = 0;
  const earlier = createEarlier((key) => { worked += 1; return [key.length, worked]; }, 5);
  const first = earlier(['a', 'bb', 'ccc']);
  assert.deepEqual([...first], [[1, 1], [2, 2], [3, 3]]);
  assert.deepEqual([...earlier(['a', 'bb', 'ccc', 'dddd'])], [[1, 1], [2, 2], [3, 3], [4, 4]]);
  assert.equal(worked, 4);
  // What it keeps stays small.
  earlier(['eeeee', 'ffffff']);
  earlier(['a']);
  assert.equal(worked, 7);
});
