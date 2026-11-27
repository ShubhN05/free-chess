import test from 'node:test';
import assert from 'node:assert/strict';
import { routeName } from '../../src/shared/router.js';

test('route names', () => {
  assert.equal(routeName('#/play'), 'play');
  assert.equal(routeName('#/game'), 'game');
  for (const h of ['', '#', '#/', '#/nope', '#/game/x', '#/__proto__', 'play'])
    assert.equal(routeName(h), 'home', h);
});
