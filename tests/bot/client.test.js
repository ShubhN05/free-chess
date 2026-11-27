import test from 'node:test';
import assert from 'node:assert/strict';
import { createBotClient } from '../../src/bot/client.js';

const fakeWorker = () => {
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
const tick = () => new Promise(resolve => setTimeout(resolve, 5));
const state = promise => {
  const box = { done: false };
  promise.then(
    value => Object.assign(box, { done: true, value }),
    error => Object.assign(box, { done: true, error }),
  );
  return box;
};
const client = (w, extra) =>
  createBotClient({ createWorker: w.create, minDelay: 0, fallback: async () => 'fallback', ...extra });
const noWorkers = () => { throw new Error('no workers'); };

test('asks the worker and ignores stale replies', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({ n: 1 }, 'easy'));
  const [sent] = w.made[0].sent;
  assert.deepEqual([sent.save, sent.level], [{ n: 1 }, 'easy']);
  w.made[0].onmessage({ data: { id: sent.id - 1, answer: 'old' } }); await tick();
  assert.equal(box.done, false);
  w.made[0].onmessage({ data: { id: sent.id, answer: 'new' } }); await tick();
  assert.equal(box.value, 'new');
  c.think({}, 'easy');
  assert.equal(w.made.length, 1); // the same worker is used again
});

test('cancel stops the worker and silences the request', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'hard')); const first = w.made[0];
  c.cancel();
  assert.equal(first.ended, true);
  first.onmessage?.({ data: { id: first.sent[0].id, answer: 'late' } }); await tick();
  assert.equal(box.done, false);
  c.think({}, 'hard');
  assert.equal(w.made.length, 2);
});

test('destroy stops everything', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'hard'));
  c.destroy();
  const after = state(c.think({}, 'hard'));
  await tick();
  assert.deepEqual([w.made[0].ended, w.made.length, box.done, after.done], [true, 1, false, false]);
});

test('falls back when workers cannot be made', async () => {
  const c = createBotClient({ createWorker: noWorkers, minDelay: 0, fallback: async () => 'fallback' });
  assert.equal(await c.think({}, 'easy'), 'fallback');
});

test('falls back when a worker crashes, and stays on the fallback', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'easy'));
  w.made[0].onerror({ preventDefault() {} }); await tick();
  assert.equal(box.value, 'fallback');
  assert.equal(await c.think({}, 'easy'), 'fallback');
  assert.equal(w.made.length, 1);
});

test('falls back when a worker reports an error', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'easy'));
  w.made[0].onmessage({ data: { id: w.made[0].sent[0].id, error: 'x' } }); await tick();
  assert.equal(box.value, 'fallback');
});

test('a cancelled fallback never starts', async () => {
  let runs = 0;
  const c = createBotClient({ createWorker: noWorkers, minDelay: 0, fallback: async () => { runs += 1; } });
  c.think({}, 'hard'); c.cancel(); await tick();
  assert.equal(runs, 0);
});

test('a failing fallback rejects', async () => {
  const c = createBotClient({
    createWorker: noWorkers, minDelay: 0, fallback: async () => { throw new Error('boom'); },
  });
  await assert.rejects(c.think({}, 'easy'), /boom/);
});

test('moves are not instant, hints are', async () => {
  const waits = [];
  const c = createBotClient({
    createWorker: noWorkers, fallback: async () => 'a', minDelay: 500,
    pause: async ms => { waits.push(ms); },
  });
  await c.think({}, 'easy'); await c.think({}, 'hint');
  assert.equal(waits.length, 1);
  assert.ok(waits[0] > 0 && waits[0] <= 500);
});
