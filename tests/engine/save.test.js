import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { Game, toFen } from '../../src/engine/index.js';
import { run } from '../helpers.js';

const reload = g => Game.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));

test('save and load', () => {
  const g = new Game(); run(g, 'e2e4 e7e5'); g.resign('w');
  const copy = reload(g);
  assert.equal(toFen(copy.position), toFen(g.position));
  assert.deepEqual(copy.status(), g.status());
  assert.equal(copy.history().length, 2);
});

test('a claimed draw and a finished game survive saving', () => {
  const g = new Game(); run(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  g.claimDraw({ from: 'f6', to: 'g8' });
  assert.deepEqual(reload(g).status(), g.status());
  const mate = new Game(); run(mate, 'f2f3 e7e5 g2g4 d8h4');
  assert.equal(reload(mate).status().reason, 'checkmate');
});

test('changing the saved copy does not change the game', () => {
  const g = new Game(); g.agreeDraw();
  g.toJSON().ending.result = 'w';
  assert.equal(g.status().result, 'draw');
});

test('promotion survives saving, bad promotion text throws', () => {
  const start = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
  const g = new Game(start); g.play({ from: 'a7', to: 'a8', promotion: 'N' });
  assert.deepEqual(g.toJSON().moves, ['a7a8n']);
  assert.equal(toFen(reload(g).position), toFen(g.position));
  for (const move of ['a7a8', 'a7a8k', 'a7a8N'])
    assert.throws(() => Game.fromJSON({ ...g.toJSON(), moves: [move] }), Error, move);
  assert.throws(() => Game.fromJSON({ ...new Game().toJSON(), moves: ['e2e4q'] }), Error);
});

test('damaged saves throw', () => {
  const good = new Game().toJSON();
  for (const bad of [null, undefined, {}, 'text', { ...good, version: 2 }, { ...good, start: 'x' },
    { ...good, start: undefined }, { ...good, moves: ['e2e5'] }, { ...good, moves: 'e2e4' },
    { ...good, moves: [5] }, { ...good, ending: { result: 'x', reason: 'y' } },
    { ...good, ending: { result: 'w', reason: 'agreement' } },
    { ...good, ending: { result: 'draw', reason: 'threefold' } },
    { ...good, ending: 'draw' },
    { ...good, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], ending: { result: 'draw', reason: 'agreement' } }])
    assert.throws(() => Game.fromJSON(bad), Error, JSON.stringify(bad));
});

test('engine stays free of screen code', () => {
  for (const f of readdirSync('src/engine'))
    assert.doesNotMatch(readFileSync('src/engine/' + f, 'utf8'),
      /\b(document|window|localStorage)\b/, f);
});
