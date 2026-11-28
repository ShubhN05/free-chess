import test from 'node:test';
import assert from 'node:assert/strict';
import { createDragTracker } from '../../src/board/2d/drag.js';

const tracker = (draggable = true) => {
  const log = [];
  const t = createDragTracker({
    canDrag: () => draggable,
    onTap: s => log.push(['tap', s]),
    onDragStart: s => log.push(['start', s]),
    onDragMove: () => {},
    onDrop: (a, b) => log.push(['drop', a, b]),
  });
  return { t, log };
};
const at = (square, x, y = 0, id = 1) => ({ id, square, x, y });

test('small movement is a tap', () => {
  const { t, log } = tracker();
  t.down(at(12, 0)); t.move(at(12, 3)); t.up(at(12, 3));
  assert.deepEqual(log, [['tap', 12]]);
});

test('a drag starts once and drops', () => {
  const { t, log } = tracker();
  t.down(at(12, 0)); t.move(at(20, 20)); t.move(at(28, 40)); t.up(at(28, 40));
  assert.deepEqual(log, [['start', 12], ['drop', 12, 28]]);
});

test('outside the board or interrupted drops nowhere', () => {
  const a = tracker();
  a.t.down(at(12, 0)); a.t.move(at(null, 50)); a.t.up(at(null, 50));
  assert.deepEqual(a.log.at(-1), ['drop', 12, null]);
  const b = tracker();
  b.t.down(at(12, 0)); b.t.move(at(20, 50)); b.t.cancel(at(20, 50)); b.t.up(at(20, 50));
  assert.deepEqual(b.log.at(-1), ['drop', 12, null]);
  assert.equal(b.log.length, 2);
});

test('a second finger is ignored', () => {
  const { t, log } = tracker();
  t.down(at(12, 0, 0, 1)); t.down(at(52, 0, 0, 2));
  t.move(at(52, 90, 0, 2)); t.cancel(at(52, 90, 0, 2)); t.up(at(52, 0, 0, 2));
  assert.deepEqual(log, []);
  t.up(at(12, 0, 0, 1));
  assert.deepEqual(log, [['tap', 12]]);
});

test('dragging something that cannot move does nothing', () => {
  const { t, log } = tracker(false);
  t.down(at(30, 0)); t.move(at(38, 40)); t.up(at(38, 40));
  assert.deepEqual(log, []);
});

test('presses off the board are ignored', () => {
  const { t, log } = tracker();
  t.down(at(null, 0)); t.up(at(null, 0));
  assert.deepEqual(log, []);
});

test('released waits until the finger is lifted', async () => {
  const { t } = tracker();
  let free = false;
  await t.released();
  assert.equal(t.holding(), false);
  t.down(at(12, 0));
  assert.equal(t.holding(), true);
  t.released().then(() => { free = true; });
  t.move(at(20, 20));
  await Promise.resolve();
  assert.equal(free, false);
  t.up(at(28, 40));
  await Promise.resolve();
  assert.equal(free, true);
  assert.equal(t.holding(), false);
});

test('an interrupted press also counts as released', async () => {
  for (const end of [t => t.cancel(at(12, 0)), t => { t.move(at(20, 20)); t.down(at(5, 0, 0, 2)); }]) {
    const { t } = tracker();
    let free = false;
    t.down(at(12, 0));
    t.released().then(() => { free = true; });
    end(t);
    await Promise.resolve();
    assert.equal(free, true);
  }
});
