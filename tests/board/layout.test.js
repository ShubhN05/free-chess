import test from 'node:test';
import assert from 'node:assert/strict';
import { squareAt, cellOf } from '../../src/board/2d/layout.js';

test('screen points to squares', () => {
  assert.equal(squareAt(0, 0, 800, 'w'), 56);
  assert.equal(squareAt(799, 799, 800, 'w'), 7);
  assert.equal(squareAt(0, 0, 800, 'b'), 7);
  assert.equal(squareAt(799, 799, 800, 'b'), 56);
  for (const [x, y] of [[-1, 0], [0, -1], [800, 0], [0, 800]])
    assert.equal(squareAt(x, y, 800, 'w'), null);
  assert.equal(squareAt(10, 10, 0, 'w'), null);
});

test('squares to screen cells, and back', () => {
  assert.deepEqual(cellOf(0, 'w'), { col: 0, row: 7 });
  assert.deepEqual(cellOf(0, 'b'), { col: 7, row: 0 });
  for (const orientation of ['w', 'b']) {
    for (let square = 0; square < 64; square++) {
      const { col, row } = cellOf(square, orientation);
      assert.equal(squareAt(col * 100 + 50, row * 100 + 50, 800, orientation), square);
    }
  }
});
