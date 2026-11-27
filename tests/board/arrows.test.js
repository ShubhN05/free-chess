import test from 'node:test';
import assert from 'node:assert/strict';
import { arrowLine, arrowHead } from '../../src/board/2d/arrows.js';

const near = (actual, expected) => {
  for (const key of Object.keys(expected))
    assert.ok(Math.abs(actual[key] - expected[key]) < 0.001, `${key}: ${actual[key]}`);
};

test('an arrow runs from centre to just short of the target centre', () => {
  near(arrowLine(0, 56, 'w'), { x1: 0.5, y1: 7.5, x2: 0.5, y2: 0.8 });
  near(arrowLine(0, 56, 'b'), { x1: 7.5, y1: 0.5, x2: 7.5, y2: 7.2 });
});

test('a slanted arrow is shortened along its own direction', () => {
  const line = arrowLine(0, 63, 'w');
  near({ short: Math.hypot(7.5 - line.x2, 0.5 - line.y2) }, { short: 0.3 });
  near({ slope: (line.x2 - line.x1) + (line.y2 - line.y1) }, { slope: 0 });
});

test('the head points forward from the end of the line', () => {
  const [tip, left, right] = arrowHead({ x1: 0.5, y1: 7.5, x2: 0.5, y2: 0.8 });
  assert.ok(tip[1] < 0.8 && Math.abs(tip[0] - 0.5) < 0.001);
  near({ y: left[1], other: right[1] }, { y: 0.8, other: 0.8 });
  assert.ok(Math.abs(left[0] - right[0]) > 0.3);
});
