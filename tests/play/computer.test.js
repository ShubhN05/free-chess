import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, squareIndex } from '../../src/engine/index.js';
import { createPlayController } from '../../src/screens/play/controller.js';

const fakeBot = () => {
  const calls = [];
  return {
    calls,
    cancelled: 0,
    think: (save, level) => new Promise((resolve, reject) => calls.push({ save, level, resolve, reject })),
    cancel() { this.cancelled += 1; },
  };
};
const vs = (human = 'w') => {
  const bot = fakeBot();
  const c = createPlayController({
    game: new Game(), mode: { type: 'computer', level: 'easy', human }, bot,
  });
  return { c, bot };
};
const tick = () => new Promise(resolve => setImmediate(resolve));
const reply = async (call, from, to) => {
  call.resolve({ type: 'move', move: { from, to } });
  await tick();
};
const sq = squareIndex;
const tapMove = (c, m) => { c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2))); };

test('the computer replies, and you cannot act on its turn', async () => {
  const { c, bot } = vs(); assert.equal(bot.calls.length, 0);
  tapMove(c, 'e2e4');
  assert.deepEqual([bot.calls.length, bot.calls[0].level, bot.calls[0].save.moves], [1, 'easy', ['e2e4']]);
  assert.equal(c.view().thinking, true);
  c.tap(sq('e7')); c.hint(); c.claim(); c.offerDraw();
  assert.deepEqual([c.view().selected, c.view().pending, c.canDrag(sq('d2')), bot.calls.length],
    [null, null, false, 1]);
  await reply(bot.calls[0], 'e7', 'e5');
  assert.deepEqual([c.game.history().length, c.view().thinking], [2, false]);
});

test('the computer starts when you play Black', async () => {
  const { c, bot } = vs('b');
  assert.deepEqual([bot.calls.length, c.view().orientation, c.view().canUndo], [1, 'b', false]);
  c.undo();
  assert.equal(bot.cancelled, 0); // nothing to undo, so it keeps thinking
  await reply(bot.calls[0], 'e2', 'e4');
  assert.equal(c.view().canUndo, false);
  c.undo(); assert.equal(c.game.history().length, 1);
  tapMove(c, 'e7e5'); assert.equal(c.view().canUndo, true);
});

test('flip turns the board for either colour', () => {
  const { c } = vs('b');
  c.flip();
  assert.equal(c.view().orientation, 'w');
});

test('undo takes back your move and the reply', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4'); await reply(bot.calls[0], 'e7', 'e5');
  c.undo(); assert.deepEqual([c.game.history().length, bot.calls.length], [0, 1]);
});

test('late answers are ignored after undo or leaving', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4'); c.undo();
  assert.ok(bot.cancelled > 0);
  await reply(bot.calls[0], 'e7', 'e5');
  assert.equal(c.game.history().length, 0);
  tapMove(c, 'e2e4'); c.destroy(); await reply(bot.calls[1], 'e7', 'e5');
  assert.equal(c.game.history().length, 1);
});

test('resigning while it thinks, then undo', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4');
  c.resign(); assert.deepEqual(c.view().pending, { type: 'resign', color: 'w' });
  await reply(bot.calls[0], 'e7', 'e5'); assert.equal(c.game.history().length, 1);
  c.answer(false); assert.equal(bot.calls.length, 2);
  c.resign(); c.answer(true);
  assert.deepEqual([c.view().status.result, c.view().thinking], ['b', false]);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, bot.calls.length], [false, 1, 3]);
});

test('resigning as Black before your first move, then undo', async () => {
  const { c, bot } = vs('b'); await reply(bot.calls[0], 'e2', 'e4');
  c.resign(); c.answer(true);
  assert.equal(c.view().canUndo, true);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, c.view().turn], [false, 1, 'b']);
  assert.equal(c.view().canUndo, false);
});

test('undo after the computer claims a draw returns to your turn', async () => {
  const { c, bot } = vs();
  for (const [mine, from, to] of [['g1f3', 'g8', 'f6'], ['f3g1', 'f6', 'g8'], ['g1f3', 'g8', 'f6']]) {
    tapMove(c, mine); await reply(bot.calls.at(-1), from, to);
  }
  tapMove(c, 'f3g1');
  assert.equal(c.view().claim, 'none'); // it is not your turn
  bot.calls.at(-1).resolve({ type: 'claim', move: { from: 'f6', to: 'g8' } }); await tick();
  assert.equal(c.view().status.reason, 'threefold');
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, c.view().turn], [false, 6, 'w']);
});

test('hint shows a move without playing it', async () => {
  const { c, bot } = vs(); c.hint(); c.hint();
  assert.deepEqual([bot.calls.length, bot.calls[0].level, c.view().hinting], [1, 'hint', true]);
  await reply(bot.calls[0], 'e2', 'e4');
  assert.deepEqual([c.view().hint, c.game.history().length], [{ from: sq('e2'), to: sq('e4') }, 0]);
  tapMove(c, 'd2d4'); assert.equal(c.view().hint, null);
});

test('moving cancels a waiting hint', async () => {
  const { c, bot } = vs(); c.hint(); tapMove(c, 'd2d4');
  assert.ok(bot.cancelled > 0);
  await reply(bot.calls[0], 'e2', 'e4');
  assert.deepEqual([c.view().hint, c.view().hinting, c.game.history().length], [null, false, 1]);
});

test('a failure is reported and can be retried', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4');
  bot.calls[0].reject(new Error('x')); await tick();
  assert.deepEqual([c.view().botFailed, c.view().thinking, bot.calls.length], [true, false, 1]);
  c.retry(); assert.deepEqual([c.view().botFailed, bot.calls.length], [false, 2]);
});

test('an impossible answer counts as a failure', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4');
  await reply(bot.calls[0], 'e2', 'e4');
  assert.deepEqual([c.view().botFailed, c.game.history().length], [true, 1]);
});

test('a friend game never asks a computer', () => {
  const c = createPlayController({ game: new Game() });
  tapMove(c, 'e2e4'); c.hint(); c.retry();
  assert.deepEqual([c.view().thinking, c.view().hinting, c.view().mode.type], [false, false, 'friend']);
});

test('a hint disappears when the game ends or a question opens', async () => {
  const { c, bot } = vs(); c.hint(); await reply(bot.calls[0], 'e2', 'e4');
  assert.ok(c.view().hint);
  c.resign();
  assert.equal(c.view().hint, null);
  c.answer(true);
  assert.equal(c.view().hint, null);
});
