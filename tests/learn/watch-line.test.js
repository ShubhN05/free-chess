import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex, START_FEN } from '../../src/engine/index.js';
import { validateLesson } from '../../src/learn/validate.js';
import { createLessonController } from '../../src/learn/lesson.js';
import { finalPosition } from '../../src/learn/watch.js';

const sq = squareIndex;
const lesson = watch => ({
  id: 'x', watch, tries: [],
  checks: [{ question: 'Q?', choices: ['a', 'b'], answer: 0, explain: 'E.' }],
});
const step = { fen: START_FEN, say: 'Italian.', line: ['e2e4', 'e7e5', 'g1f3'] };

function clock() {
  const waiting = [];
  return {
    schedule(run) {
      const item = { run };
      waiting.push(item);
      return () => { const i = waiting.indexOf(item); if (i >= 0) waiting.splice(i, 1); };
    },
    tick() { const item = waiting.shift(); item?.run(); return Boolean(item); },
    size: () => waiting.length,
  };
}

test('a line in a watch step must be legal, move by move', () => {
  assert.deepEqual(validateLesson(lesson([step])), []);
  for (const bad of [{ ...step, line: ['e2e4', 'e2e4'] }, { ...step, line: [] },
    { ...step, line: 'e2e4' }, { ...step, move: 'e2e4' }]) {
    assert.ok(validateLesson(lesson([bad])).length > 0, JSON.stringify(bad));
  }
});

test('the final position of a step has the whole line played', () => {
  const { board, turn } = finalPosition(step);
  assert.deepEqual([board[sq('f3')], board[sq('e5')], turn], ['N', 'p', 'b']);
});

test('the moves of a line appear one at a time', () => {
  const time = clock();
  const c = createLessonController(lesson([step]), { schedule: time.schedule });
  assert.equal(c.view().position.board[sq('e4')], null);
  time.tick();
  assert.equal(c.view().position.board[sq('e4')], 'P');
  assert.equal(c.view().position.board[sq('e5')], null);
  time.tick(); time.tick();
  assert.deepEqual(c.view().lastMove, { from: sq('g1'), to: sq('f3') });
  assert.equal(time.size(), 0);
});

test('Play all waits for the last move before the next step', () => {
  const time = clock();
  const c = createLessonController(
    lesson([step, { fen: START_FEN, say: 'Two.' }]), { schedule: time.schedule });
  c.playAll();
  time.tick(); time.tick();
  assert.equal(c.view().index, 0);
  assert.equal(time.size(), 1); // only the third move is waiting
  time.tick(); time.tick();
  assert.deepEqual([c.view().index, c.view().playing], [1, false]);
});

test('leaving in the middle of a line stops it', () => {
  const time = clock();
  const c = createLessonController(lesson([step]), { schedule: time.schedule });
  time.tick();
  c.destroy();
  assert.equal(time.size(), 0);
});
