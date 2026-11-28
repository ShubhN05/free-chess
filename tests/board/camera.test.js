import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cameraFor, project, unproject, sceneLayout, squarePlace, squareFromPoint,
  spriteBox, spriteAt, pickSquare,
} from '../../src/board/scene/camera.js';

const MARGIN = 0.0512;
const TALLEST = 1.46;
const WIDTHS = [300, 355, 520, 560, 900];
const squares = Array.from({ length: 64 }, (_, i) => i);
const near = (a, b, within = 1e-6) => assert.ok(Math.abs(a - b) < within, `${a} is not ${b}`);
const setup = width => {
  const camera = cameraFor(width);
  return { camera, layout: sceneLayout(width, camera, TALLEST, MARGIN) };
};

test('a point can be projected and found again', () => {
  const camera = cameraFor(560);
  for (const point of [{ x: 0, y: 0 }, { x: 140, y: -200 }, { x: -190, y: 210 }]) {
    const back = unproject(project(point, 500, camera), 500, camera);
    near(back.x, point.x);
    near(back.y, point.y);
  }
});

test('the far side is smaller, but at least three quarters of the near side', () => {
  for (const width of WIDTHS) {
    const { camera } = setup(width);
    const ratio = project({ x: 200, y: -250 }, 500, camera).x / project({ x: 200, y: 250 }, 500, camera).x;
    assert.ok(ratio < 1 && ratio >= 0.75, `${width}: ${ratio}`);
  }
});

test('the whole board and every piece fit inside the scene', () => {
  for (const width of WIDTHS) {
    const { camera, layout } = setup(width);
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        const corner = project({ x: x * layout.size, y: y * layout.size }, layout.size, camera);
        const sx = layout.centre.x + corner.x;
        const sy = layout.centre.y + corner.y;
        assert.ok(sx >= 0 && sx <= width && sy >= 0 && sy <= layout.height, `${width}: ${sx}, ${sy}`);
      }
    }
    for (const square of squares) {
      const place = squarePlace(square, 'w', layout, camera, MARGIN);
      assert.ok(place.y - TALLEST * place.unit >= 0, `${width}: square ${square} is cut off`);
    }
  }
});

test('squares on a phone are big enough to tap', () => {
  const { camera, layout } = setup(355);
  const far = squarePlace(56, 'w', layout, camera, MARGIN);
  const behind = squarePlace(48, 'w', layout, camera, MARGIN);
  assert.ok(far.unit >= 30, `width ${far.unit}`);
  assert.ok(behind.mid.y - far.mid.y >= 23, `height ${behind.mid.y - far.mid.y}`);
});

test('your own side is at the bottom', () => {
  const { camera, layout } = setup(560);
  const at = (square, side) => squarePlace(square, side, layout, camera, MARGIN).mid;
  assert.ok(at(0, 'w').y > at(56, 'w').y && at(0, 'w').x < at(7, 'w').x);
  assert.ok(at(63, 'b').y > at(7, 'b').y && at(63, 'b').x < at(56, 'b').x);
});

test('the middle of every square is found as that square', () => {
  for (const width of [355, 560]) {
    const { camera, layout } = setup(width);
    for (const side of ['w', 'b']) {
      for (const square of squares) {
        const { mid } = squarePlace(square, side, layout, camera, MARGIN);
        assert.equal(squareFromPoint(mid, side, layout, camera, MARGIN), square);
      }
    }
    assert.equal(squareFromPoint({ x: 2, y: 2 }, 'w', layout, camera, MARGIN), null);
  }
});

test('a tap on a figure finds the front one', () => {
  const place = { x: 100, y: 200, unit: 50 };
  const figure = { width: 100, height: 200, tall: 1.6 };
  const box = spriteBox(place, figure);
  assert.deepEqual(box, { left: 80, top: 120, width: 40, height: 80 });
  const sprites = [
    { square: 52, ...box },
    { square: 44, ...spriteBox({ x: 100, y: 235, unit: 52 }, figure) },
  ];
  assert.equal(spriteAt(sprites, 100, 190), 44, 'both cover it: the nearer wins');
  assert.equal(spriteAt(sprites, 100, 125), 52, 'only the far one reaches');
  assert.equal(spriteAt(sprites, 81, 125), null, 'the empty edge of a picture');
  assert.equal(spriteAt(sprites, 300, 190), null);
});

test('what a touch means, between the floor and a figure in front of it', () => {
  const touch = more => pickSquare({ ground: 36, hit: 12, targets: [], ...more });
  assert.equal(touch({}), 12, 'the figure');
  assert.equal(touch({ targets: [36] }), 12, 'a move behind it, but the figure was touched');
  assert.equal(touch({ targets: [36], onMarker: true }), 36, 'the dot of the move');
  assert.equal(touch({ targets: [36], dragging: true }), 36, 'a dragged piece goes to a square');
  assert.equal(touch({ targets: [12, 36], onMarker: true }), 12, 'a figure that can be taken');
  assert.equal(touch({ targets: [36], hit: null }), 36);
  assert.equal(pickSquare({ ground: null, hit: 60, targets: [] }), 60);
  assert.equal(pickSquare({ ground: null, hit: null, targets: [] }), null);
});
