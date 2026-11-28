import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../../src/shared/storage.js';
import play from '../../content/play.js';

const memory = (values = {}) => ({
  getItem: key => values[key] ?? null,
  setItem: (key, value) => { values[key] = value; },
  removeItem: key => { delete values[key]; },
});

test('animation is on unless the device asks for less movement', () => {
  const store = createStore(memory());
  assert.equal(store.loadMotion(false), true);
  assert.equal(store.loadMotion(true), false);
});

test('the player choice is remembered and wins over the device', () => {
  const store = createStore(memory());
  store.saveMotion(false);
  assert.equal(store.loadMotion(false), false);
  store.saveMotion(true);
  assert.equal(store.loadMotion(true), true);
});

test('damaged or blocked storage falls back to the device setting', () => {
  assert.equal(createStore(memory({ 'freechess.motion': 'maybe' })).loadMotion(false), true);
  const blocked = createStore(null);
  assert.equal(blocked.loadMotion(true), false);
  assert.doesNotThrow(() => blocked.saveMotion(true));
});

test('the animation button says what it is set to', () => {
  assert.equal(play.game.buttons.motionOn, 'Animation: on');
  assert.equal(play.game.buttons.motionOff, 'Animation: off');
});
