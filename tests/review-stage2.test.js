// Problems found by the stage 2 code review.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game } from '../src/engine/index.js';
import { createRouter } from '../src/shared/router.js';
import { createPressGuard } from '../src/shared/press-guard.js';
import { createDragTracker } from '../src/board/2d/drag.js';
import { createStore, newGameId } from '../src/shared/storage.js';
import words from '../content/play.js';
import { run } from './helpers.js';

test('a redirect replaces the page, so Back does not get stuck', () => {
  const log = [];
  globalThis.window = { addEventListener() {}, scrollTo() {} };
  globalThis.location = {
    value: '#/',
    get hash() { return this.value; },
    set hash(next) { log.push(['push', next]); },
    replace(next) { log.push(['replace', next]); },
  };
  const context = {};
  createRouter({ replaceChildren() {} }, { home: () => null }, context);
  context.go('play');
  context.go('play', { replace: true });
  context.go('home', { replace: true });
  assert.deepEqual(log, [['push', '#/play'], ['replace', '#/play'], ['replace', '#/']]);
  delete globalThis.window;
  delete globalThis.location;
  assert.match(readFileSync('src/screens/play/game-screen.js', 'utf8'),
    /go\('play', \{ replace: true \}\)/);
});

test('a question box ignores presses just after it opens', () => {
  let time = 1000;
  const ready = createPressGuard({ now: () => time });
  assert.equal(ready(), false); // the click left over from the tap that opened it
  time = 1300;
  assert.equal(ready(), false); // the second half of a double tap
  time = 1351;
  assert.equal(ready(), true);
});

test('a second finger during a drag cancels the move', () => {
  const log = [];
  const t = createDragTracker({
    canDrag: () => true,
    onTap: s => log.push(['tap', s]),
    onDragStart: s => log.push(['start', s]),
    onDragMove: () => {},
    onDrop: (a, b) => log.push(['drop', a, b]),
  });
  const at = (square, x, id) => ({ id, square, x, y: 0 });
  t.down(at(12, 0, 1)); t.move(at(20, 20, 1));
  t.down(at(52, 0, 2)); t.up(at(52, 0, 2)); t.up(at(28, 40, 1));
  assert.deepEqual(log, [['start', 12], ['drop', 12, null]]);
});

const fake = () => {
  const data = new Map();
  return {
    data,
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  };
};
const played = moves => { const game = new Game(); run(game, moves); return game; };

test('a game ending in one tab does not delete another game', () => {
  const store = createStore(fake());
  const [first, second] = [newGameId(), newGameId()];
  assert.notEqual(first, second);
  const old = played('e2e4');
  store.saveGame({ id: first, game: old });
  store.saveGame({ id: second, game: played('d2d4') });
  old.resign('b');
  store.saveGame({ id: first, game: old });
  assert.equal(store.loadGame().id, second);
  const current = store.loadGame();
  current.game.resign('b');
  store.saveGame(current);
  assert.equal(store.loadGame(), null);
});

test('the draw offer says who must answer', () => {
  assert.equal(words.ask.offer.message, '{colour} offers a draw. {other}, do you accept?');
});

test('a long press on iPhone does not start text selection', () => {
  const css = readFileSync('styles/board.css', 'utf8');
  assert.match(css, /-webkit-user-select: none/);
  assert.match(css, /-webkit-touch-callout: none/);
});
