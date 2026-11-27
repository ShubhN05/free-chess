import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { createStore } from '../../src/shared/storage.js';
import { run } from '../helpers.js';

const fake = () => {
  const data = new Map();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  };
};
const started = () => { const game = new Game(); run(game, 'e2e4'); return game; };

test('a game is saved and restored', () => {
  const store = createStore(fake());
  assert.equal(store.saveGame({ game: started(), autoFlip: true, flipped: true }), true);
  const saved = store.loadGame();
  assert.deepEqual([saved.autoFlip, saved.flipped, saved.game.history().length], [true, true, 1]);
});

test('finished or empty games are not kept', () => {
  const store = createStore(fake());
  const game = started();
  store.saveGame({ game });
  game.resign('b');
  assert.equal(store.saveGame({ game }), false);
  assert.equal(store.loadGame(), null);
  assert.equal(store.saveGame({ game: new Game() }), false);
});

test('damaged data is removed', () => {
  const finished = started(); finished.agreeDraw();
  for (const text of ['{', 'null', '[]', '{"game":{"version":9}}',
    JSON.stringify({ game: finished.toJSON() })]) {
    const backend = fake();
    backend.data.set('freechess.game', text);
    assert.equal(createStore(backend).loadGame(), null, text);
    assert.equal(backend.data.has('freechess.game'), false, text);
  }
});

test('blocked or missing storage never breaks the site', () => {
  const blocked = () => { throw new Error('blocked'); };
  for (const backend of [null, { getItem: blocked, setItem: blocked, removeItem: blocked }]) {
    const store = createStore(backend);
    assert.equal(store.saveGame({ game: started() }), false);
    assert.equal(store.loadGame(), null);
    store.clearGame();
    store.saveSettings({ autoFlip: true });
    assert.deepEqual(store.loadSettings(), { autoFlip: false });
  }
});

test('settings', () => {
  const backend = fake();
  const store = createStore(backend);
  assert.deepEqual(store.loadSettings(), { autoFlip: false });
  store.saveSettings({ autoFlip: true });
  assert.deepEqual(store.loadSettings(), { autoFlip: true });
  backend.data.set('freechess.settings', 'null');
  assert.deepEqual(store.loadSettings(), { autoFlip: false });
});
