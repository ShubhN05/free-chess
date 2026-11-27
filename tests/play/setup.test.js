import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/engine/index.js';
import { resolveColour } from '../../src/screens/play/setup-model.js';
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

test('colour choice', () => {
  assert.equal(resolveColour('w'), 'w');
  assert.equal(resolveColour('b'), 'b');
  assert.equal(resolveColour('random', () => 0.1), 'w');
  assert.equal(resolveColour('random', () => 0.9), 'b');
});

test('the opponent is saved with the game', () => {
  const store = createStore(fake());
  const game = new Game(); run(game, 'e2e4');
  const mode = { type: 'computer', level: 'hard', human: 'w' };
  store.saveGame({ id: 'a', game, mode });
  assert.deepEqual(store.loadGame().mode, mode);
  for (const bad of [undefined, { type: 'computer', level: 'god', human: 'w' },
    { type: 'computer', level: 'hint', human: 'w' },
    { type: 'computer', level: 'easy', human: 'x' }, 'computer']) {
    store.saveGame({ id: 'a', game, mode: bad });
    assert.deepEqual(store.loadGame().mode, { type: 'friend' });
  }
});

test('choices are remembered and checked', () => {
  const backend = fake(); const store = createStore(backend);
  const standard = { opponent: 'friend', level: 'easy', colour: 'w' };
  assert.deepEqual(store.loadChoice(), standard);
  store.saveChoice({ opponent: 'computer', level: 'medium', colour: 'random' });
  assert.deepEqual(store.loadChoice(), { opponent: 'computer', level: 'medium', colour: 'random' });
  for (const text of ['{', 'null', '{"level":"god","colour":7}']) {
    backend.data.set('freechess.choice', text);
    assert.deepEqual(store.loadChoice(), standard, text);
  }
  assert.deepEqual(createStore(null).loadChoice(), standard);
  createStore(null).saveChoice(standard);
});
