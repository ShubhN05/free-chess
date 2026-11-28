// Taps on the tilted board, with the real castle's figures and sizes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex } from '../../src/engine/index.js';
import {
  cameraFor, sceneLayout, squarePlace, spriteBox, squareTouched,
} from '../../src/board/scene/camera.js';
import world from '../../themes/worlds/wizard-castle/theme.js';

const square = squareIndex;
const WIDTHS = [355, 553, 704];

// A scene with the given pieces; `touch(x, y, targets)` says which square is meant.
function scene(width, orientation, pieces) {
  const camera = cameraFor(width);
  const layout = sceneLayout(width, camera, world.pieces.w.K.tall, world.margin);
  const place = name => squarePlace(square(name), orientation, layout, camera, world.margin);
  const figures = Object.entries(pieces).map(([name, piece]) => {
    const side = piece === piece.toUpperCase() ? 'w' : 'b';
    return { square: square(name), ...spriteBox(place(name), world.pieces[side][piece.toUpperCase()]) };
  });
  const touch = (x, y, targets, dragging = false) => squareTouched({ x, y }, {
    orientation, layout, camera, margin: world.margin, figures, targets: targets.map(square), dragging,
  });
  // A point on the middle line of a figure, `share` of the way up.
  const up = (name, share) => {
    const box = figures.find(figure => figure.square === square(name));
    return [box.left + box.width / 2, box.top + box.height * (1 - share)];
  };
  return { place, touch, up };
}

const queenTargets = ['c4', 'b4', 'a4', 'd5', 'd6', 'd3', 'd2', 'c5', 'e5', 'e3', 'c3'];

test('a figure that can be taken is taken wherever it is touched', () => {
  for (const width of WIDTHS) {
    const { touch, up } = scene(width, 'w', { d4: 'Q', c3: 'n', e1: 'K', e8: 'k' });
    for (const share of [0.1, 0.4, 0.6, 0.75, 0.9]) {
      assert.equal(touch(...up('c3', share), queenTargets), square('c3'), `${width} ${share}`);
      assert.equal(touch(...up('c3', share), queenTargets, true), square('c3'), `drop ${width} ${share}`);
    }
  }
});

test('the same from the side of Black', () => {
  const { touch, up } = scene(704, 'b', { e5: 'q', d6: 'B', e1: 'K', e8: 'k' });
  for (const share of [0.5, 0.7, 0.9])
    assert.equal(touch(...up('d6', share), ['d5', 'd6', 'c7']), square('d6'), String(share));
});

test('touching your own other piece picks it up, even with a move behind it', () => {
  for (const width of WIDTHS) {
    const { touch, up } = scene(width, 'w', { g1: 'N', f2: 'P', e1: 'K', e8: 'k' });
    for (const share of [0.1, 0.4, 0.7, 0.85, 0.9])
      assert.equal(touch(...up('f2', share), ['f3', 'h3']), square('f2'), `${width} ${share}`);
  }
});

test('the dot of a move hidden behind a tall figure still moves there', () => {
  for (const width of WIDTHS) {
    const { place, touch } = scene(width, 'w', { e1: 'K', d1: 'Q', e8: 'k' });
    const { mid } = place('e2');
    assert.equal(touch(mid.x, mid.y, ['e2']), square('e2'), String(width));
  }
});

test('dropping a dragged piece goes to the square, not to a figure in front', () => {
  for (const width of WIDTHS) {
    const { place, touch } = scene(width, 'w', { e1: 'K', a1: 'R', e8: 'k' });
    const { mid, unit } = place('e2');
    // Just under the middle of e2, where the king's head is in the way.
    assert.equal(touch(mid.x, mid.y + unit * 0.3, ['e2'], true), square('e2'), String(width));
  }
});

test('bare floor you can move to is chosen', () => {
  const { place, touch } = scene(553, 'w', { b1: 'N', e1: 'K', e8: 'k' });
  const { mid, unit } = place('c3');
  assert.equal(touch(mid.x + unit * 0.35, mid.y, ['a3', 'c3']), square('c3'));
});
