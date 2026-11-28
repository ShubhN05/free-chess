import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWorld } from '../../src/shared/worlds.js';
import { createStore } from '../../src/shared/storage.js';

const memory = (values = {}) => ({
  getItem: key => values[key] ?? null,
  setItem: (key, value) => { values[key] = value; },
  removeItem: key => { delete values[key]; },
});

const importer = path => import(new URL(path, new URL('../../themes/index.js', import.meta.url)));

test('the chosen board is remembered; classic until one is chosen', () => {
  const store = createStore(memory());
  assert.equal(store.loadWorld(), 'classic');
  store.saveWorld('wizard-castle');
  assert.equal(store.loadWorld(), 'wizard-castle');
  assert.equal(createStore(null).loadWorld(), 'classic');
  assert.doesNotThrow(() => createStore(null).saveWorld('wizard-castle'));
});

test('a world is ready only when all its pictures have arrived', async () => {
  const asked = [];
  const world = await loadWorld('wizard-castle', { importer, picture: async path => { asked.push(path); } });
  assert.equal(world.id, 'wizard-castle');
  assert.equal(asked.length, 14, 'twelve pieces, the board and the room');
  assert.ok(asked.every(path => path.startsWith('themes/worlds/wizard-castle/')));
});

test('classic, unknown names and missing pictures give the classic board', async () => {
  const picture = async () => {};
  assert.equal(await loadWorld('classic', { importer, picture }), null);
  assert.equal(await loadWorld('../boards', { importer, picture }), null);
  const missing = async path => { if (path.endsWith('wk.webp')) throw new Error('404'); };
  assert.equal(await loadWorld('wizard-castle', { importer, picture: missing }), null);
});

test('pictures that never arrive do not keep the player waiting for ever', async () => {
  const never = () => new Promise(() => {});
  assert.equal(await loadWorld('wizard-castle', { importer, picture: never, patience: 20 }), null);
});
