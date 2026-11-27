import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../src/shared/storage.js';
import { createProgress } from '../../src/learn/progress.js';
import { createReview } from '../../src/learn/review.js';

const day = 864e5;
const fake = () => {
  const data = new Map();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  };
};

test('ticks and continue', () => {
  const p = createProgress(createStore(fake()), () => 0);
  assert.equal(p.started(), false); p.markDone('board'); p.markDone('board');
  assert.deepEqual([p.isDone('board'), p.continueTopic(['board', 'names']), p.started()], [true, 'names', true]);
  assert.equal(p.continueTopic(['board']), null);
});

test('progress is kept for the next visit', () => {
  const backend = fake();
  createProgress(createStore(backend), () => 0).markDone('rook');
  assert.equal(createProgress(createStore(backend), () => 0).isDone('rook'), true);
});

test('two open pages do not erase each other', () => {
  const backend = fake();
  const first = createProgress(createStore(backend), () => 0);
  const second = createProgress(createStore(backend), () => 0);
  first.markDone('rook'); second.markDone('bishop');
  assert.deepEqual([first.isDone('rook'), first.isDone('bishop')], [true, true]);
});

test('missed questions return after 1, 3 and 7 days', () => {
  let time = 0; const p = createProgress(createStore(fake()), () => time);
  p.miss('rook', 0); assert.equal(p.due().length, 0);
  for (const wait of [1, 3, 7]) {
    time += wait * day - 1; assert.equal(p.due().length, 0, `before ${wait}`);
    time += 1; assert.equal(p.due().length, 1, `after ${wait}`);
    p.answer('rook', 0, true);
  }
  time += 30 * day; assert.equal(p.due().length, 0);
});

test('ten at a time, oldest first; a wrong answer starts again', () => {
  let time = 0; const p = createProgress(createStore(fake()), () => time);
  for (let i = 0; i < 15; i++) { time = i; p.miss('t' + i, 0); }
  time = 2 * day;
  assert.deepEqual([p.due().length, p.due()[0].topicId], [10, 't0']);
  p.answer('t0', 0, false); assert.equal(p.due()[0].topicId, 't1');
  time += day; assert.ok(p.due(20).some(item => item.topicId === 't0'));
});

test('the same question is kept once, and can be dropped', () => {
  let time = 0; const p = createProgress(createStore(fake()), () => time);
  p.miss('rook', 0); p.miss('rook', 0); p.miss('rook', 1);
  time = day; assert.equal(p.due().length, 2);
  p.forget('rook', 0); assert.deepEqual(p.due(), [{ topicId: 'rook', check: 1 }]);
  p.answer('nope', 3, true); assert.equal(p.due().length, 1);
});

test('reset clears everything', () => {
  const p = createProgress(createStore(fake()), () => 0);
  p.markDone('rook'); p.miss('rook', 0); p.reset();
  assert.deepEqual([p.started(), p.isDone('rook')], [false, false]);
});

test('damaged data is treated as empty', () => {
  for (const text of ['{', 'null', '[]', '"x"', '{"done":5,"review":"x"}',
    '{"done":[1,null],"review":[null,{"topic":3},{"topic":"a","check":-1,"due":0,"step":0},{"topic":"a","check":0,"due":"x","step":9}]}']) {
    const backend = fake(); backend.data.set('freechess.learn', text);
    const p = createProgress(createStore(backend), () => 10);
    assert.deepEqual([p.started(), p.due().length], [false, 0], text);
    p.markDone('x'); assert.equal(p.isDone('x'), true, text);
  }
});

test('blocked or missing storage: Learn still works while the page is open', () => {
  const blocked = () => { throw new Error('blocked'); };
  for (const backend of [null, { getItem: blocked, setItem: blocked, removeItem: blocked },
    { getItem: () => null, setItem: blocked, removeItem: blocked }]) {
    let time = 0;
    const p = createProgress(createStore(backend), () => time);
    assert.equal(p.isDone('x'), false);
    p.markDone('x'); p.miss('x', 0); time = day;
    assert.deepEqual([p.isDone('x'), p.due().length], [true, 1]);
    p.reset(); assert.equal(p.isDone('x'), false);
  }
});

// Review sittings.
const lessons = {
  rook: { checks: [
    { question: 'One?', choices: ['yes', 'no'], answer: 0, explain: 'E1' },
    { question: 'Two?', choices: ['yes', 'no'], answer: 1, explain: 'E2' },
  ] },
};
const missed = (...items) => {
  let time = 0;
  const progress = createProgress(createStore(fake()), () => time);
  items.forEach(([id, check]) => { progress.miss(id, check); time += 1; });
  time = 2 * day;
  return progress;
};
const pick = (review, text) => review.choose(review.view().choices.indexOf(text));

test('a sitting asks each due question once and counts the first answers', async () => {
  const progress = missed(['rook', 0], ['rook', 1]);
  const review = createReview({ progress, load: async id => lessons[id] ?? null });
  assert.equal(review.view().stage, 'loading');
  await review.ready;
  assert.deepEqual([review.view().stage, review.view().index, review.view().total], ['ask', 0, 2]);
  review.next(); assert.equal(review.view().index, 0); // not answered yet
  pick(review, 'yes'); assert.equal(review.view().correct, true); review.next();
  pick(review, 'yes'); pick(review, 'no'); review.next();
  assert.deepEqual(review.view(), { stage: 'summary', total: 2, right: 1 });
  assert.equal(progress.due().length, 0);
});

test('questions that no longer exist are dropped; unloaded lessons are kept', async () => {
  const progress = missed(['rook', 7], ['gone', 0], ['offline', 0]);
  const review = createReview({
    progress,
    load: async id => lessons[id] ?? null,
    exists: id => id !== 'gone',
  });
  await review.ready;
  assert.equal(review.view().stage, 'empty');
  assert.deepEqual(progress.due(), [{ topicId: 'offline', check: 0 }]);
});

test('nothing happens after leaving a review', async () => {
  let changes = 0;
  const review = createReview({ progress: missed(['rook', 0]), load: async id => lessons[id], onChange: () => changes++ });
  review.destroy(); await review.ready;
  assert.equal(changes, 0);
});
