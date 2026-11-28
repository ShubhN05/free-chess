import test from 'node:test';
import assert from 'node:assert/strict';
import { flightFrames } from '../../src/board/flight.js';

const from = { x: 0, y: 100, unit: 40 };
const to = { x: 200, y: 100, unit: 20 };

const ends = frames => {
  assert.deepEqual([frames[0].offset, frames.at(-1).offset], [0, 1]);
  assert.deepEqual([frames[0].x, frames[0].y, frames[0].unit], [0, 100, 40]);
  assert.deepEqual([frames.at(-1).x, frames.at(-1).y, frames.at(-1).unit], [200, 100, 20]);
  assert.equal(frames[0].lift, 0);
  assert.equal(frames.at(-1).lift, 0);
  frames.slice(1).forEach((frame, i) => assert.ok(frame.offset > frames[i].offset));
};

test('a glide goes straight from one square to the other', () => {
  const frames = flightFrames(from, to);
  ends(frames);
  assert.ok(frames.every(f => f.y === 100 && f.lift === 0 && f.x >= 0 && f.x <= 200));
});

test('a knight hops up in the middle', () => {
  const frames = flightFrames(from, to, { hop: true });
  ends(frames);
  assert.ok(Math.max(...frames.map(f => f.lift)) >= 0.8);
});

test('a strike pulls back before it lunges', () => {
  const frames = flightFrames(from, to, { strike: true });
  ends(frames);
  assert.ok(frames.some(f => f.x < 0), 'pulls back');
  assert.ok(frames.some(f => f.lift > 0), 'rises');
});
