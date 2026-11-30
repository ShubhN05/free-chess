// The Grand Master level: Master's search, judging with the neural network, which
// is fetched only when the level is played.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../../src/engine/index.js';
import { chooseMove, thinkAhead, ready } from '../../src/bot/choose.js';
import { createBotClient } from '../../src/bot/client.js';
import { grandReady, grandJudge, loadGrand } from '../../src/bot/grand/load.js';
import { LEVELS } from '../../src/bot/levels.js';
import { createStore } from '../../src/shared/storage.js';
import play from '../../content/play.js';
import { seeded, run } from '../helpers.js';

const quick = () => ({ random: seeded(5), overrides: { timeMs: 150 } });
// Out of the opening book at once.
const odd = () => { const game = new Game(); run(game, 'a2a4 h7h5'); return game; };

test('there is a Grand Master level above Master, and the others are as before', () => {
  assert.deepEqual(Object.keys(play.setup.levels), ['easy', 'medium', 'hard', 'master', 'grand']);
  assert.equal(play.setup.levels.grand, 'Grand Master');
  assert.equal(play.setup.levelHints.grand, 'Our strongest');
  assert.notEqual(play.setup.levelHints.master, 'Our strongest');
  const { judge, ...rest } = LEVELS.grand;
  assert.equal(judge, 'network');
  assert.deepEqual(rest, LEVELS.master);
  assert.equal(LEVELS.master.judge, undefined);
});

test('the network is not fetched for the other levels', async () => {
  for (const level of ['easy', 'medium', 'hard', 'master', 'hint']) await ready(level);
  await ready('nonsense');
  assert.equal(grandReady(), false);
  assert.ok(chooseMove(odd(), 'master', quick()).move);
  assert.equal(grandReady(), false);
});

test('its opening moves come from the book without waiting for the network', () => {
  assert.equal(chooseMove(new Game(), 'grand', { random: seeded(1) }).type, 'move');
});

test('without the network it says so, and a failed fetch can be tried again', async () => {
  assert.throws(() => chooseMove(odd(), 'grand', quick()), /network/);
  assert.equal(thinkAhead(odd(), 'grand', { timeMs: 20 }), false);
  await assert.rejects(loadGrand(async () => { throw new Error('offline'); }), /offline/);
  assert.equal(grandReady(), false);
});

test('once fetched it judges with the network, and Master still does not', async () => {
  await ready('grand');
  assert.equal(grandReady(), true);
  const judge = grandJudge();
  const original = judge.evaluate;
  let asked = 0;
  judge.evaluate = (position) => { asked += 1; return original(position); };
  chooseMove(odd(), 'master', quick());
  assert.equal(asked, 0);
  const game = odd();
  assert.ok(game.play(chooseMove(game, 'grand', quick()).move));
  assert.ok(asked > 100, `${asked}`);
});

test('it mates, promotes, thinks on the other side’s turn and keeps to the clock', async () => {
  await ready('grand');
  assert.deepEqual(chooseMove(new Game('k7/8/1K6/8/8/8/8/7R w - - 0 1'), 'grand', quick()).move,
    { from: 'h1', to: 'h8' });
  assert.equal(chooseMove(new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1'), 'grand', quick()).move.promotion, 'Q');
  const game = odd();
  assert.equal(thinkAhead(game, 'grand', { timeMs: 20 }), true);
  const started = performance.now();
  assert.ok(game.play(chooseMove(game, 'grand', { random: seeded(3), clock: { left: 3000, increment: 0 } }).move));
  assert.ok(performance.now() - started < 1200);
});

test('without a background worker the page still gets Grand Master’s move', async () => {
  const client = createBotClient({
    createWorker: () => { throw new Error('no workers'); }, pause: async () => {},
  });
  const game = odd();
  const answer = await client.think(game.toJSON(), 'grand', { left: 2000, increment: 0 });
  assert.ok(game.play(answer.move));
});

test('the choice is remembered, for a new game and a saved one', () => {
  const values = {};
  const store = createStore({
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
    removeItem: key => { delete values[key]; },
  });
  store.saveChoice({ opponent: 'computer', level: 'grand', colour: 'b' });
  assert.equal(store.loadChoice().level, 'grand');
  const game = new Game();
  game.play({ from: 'e2', to: 'e4' });
  store.saveGame({ id: 'x', game, mode: { type: 'computer', level: 'grand', human: 'b' } });
  assert.deepEqual(store.loadGame().mode, { type: 'computer', level: 'grand', human: 'b' });
});

test('the README names the level and does not pass it off as a chess title', () => {
  const readme = readFileSync('README.md', 'utf8').replace(/\s+/g, ' ');
  assert.match(readme, /Easy, Medium, Hard, Master or Grand Master/);
  assert.match(readme, /neural network/);
  assert.match(readme, /not a chess title/);
});

test('an opening move does not wait for the download; later moves do', async () => {
  let asked = 0;
  const never = () => { asked += 1; return new Promise(() => {}); };
  // In the book: the fetch is started, and not waited for.
  await ready('grand', new Game(), never);
  assert.equal(asked, 1);
  await ready('grand', odd(), async () => {});
  await assert.rejects(ready('grand', odd(), async () => { throw new Error('offline'); }), /offline/);
  // A failed fetch started during the opening harms nothing.
  await ready('grand', new Game(), async () => { throw new Error('offline'); });
});

test('a download that fails ends that turn only: the next try uses a fresh worker', async () => {
  const made = [];
  let fail = true;
  const createWorker = () => {
    const worker = {
      ended: false,
      postMessage(data) {
        const reply = fail ? { id: data.id, error: 'offline', retry: true } : { id: data.id, answer: 'a move' };
        queueMicrotask(() => this.onmessage({ data: reply }));
      },
      terminate() { this.ended = true; },
    };
    made.push(worker);
    return worker;
  };
  let onPage = 0;
  const client = createBotClient({
    createWorker, fallback: async () => { onPage += 1; return 'from the page'; }, pause: async () => {},
  });
  await assert.rejects(client.think('save', 'grand'), /offline/);
  assert.equal(made[0].ended, true);
  fail = false;
  assert.equal(await client.think('save', 'grand'), 'a move');
  assert.equal(await client.think('save', 'grand'), 'a move');
  assert.equal(made.length, 2);
  assert.equal(onPage, 0, 'the page never does the thinking');
});

test('going from one strong level to the other and back still plays', async () => {
  await ready('grand');
  for (const level of ['grand', 'master', 'grand', 'master']) {
    const game = odd();
    assert.ok(game.play(chooseMove(game, level, quick()).move), level);
  }
});
