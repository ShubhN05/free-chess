import test from 'node:test';
import assert from 'node:assert/strict';
import { squareIndex } from '../../src/engine/index.js';
import { createLessonController } from '../../src/learn/lesson.js';
import { shuffle } from '../../src/learn/shuffle.js';

const EMPTY = '8/8/8/8/8/8/8/8 w - -';
const L = {
  id: 'x',
  watch: [{ fen: EMPTY, say: 'Look.' }],
  tries: [{ goal: 'tap', fen: EMPTY, say: 'Tap e4.', squares: ['e4'] }],
  checks: [{ question: 'Q?', choices: ['right', 'wrong', 'also wrong'], answer: 0, explain: 'Because.' }],
};
const sq = squareIndex;
const right = c => c.view().choices.indexOf('right');

// Timers that run only when the test says so.
function clock() {
  const waiting = new Set();
  return {
    schedule(run) {
      const item = { run };
      waiting.add(item);
      return () => waiting.delete(item);
    },
    tick() {
      const [item] = waiting;
      if (!item) return false;
      waiting.delete(item);
      item.run();
      return true;
    },
    size: () => waiting.size,
  };
}

const moving = {
  id: 'm',
  watch: [
    { fen: '4k3/8/8/8/8/8/4P3/4K3 w - -', say: 'One.', move: 'e2e4', marks: ['e4'], arrows: [['e2', 'e4']] },
    { fen: EMPTY, say: 'Two.' },
    { fen: EMPTY, say: 'Three.' },
  ],
  tries: [{ goal: 'line', fen: '4k3/8/8/8/8/8/4P3/4K3 w - -', say: 'Play.', side: 'w', line: ['e2e4', 'e8e7', 'e4e5'] }],
  checks: L.checks,
};
const open = (lesson, options = {}) => {
  const time = clock();
  const c = createLessonController(lesson, { schedule: time.schedule, ...options });
  return { c, time };
};

test('watch, try, check, done', () => {
  let done = 0;
  const { c } = open(L, { random: () => 0.9, onDone: () => done++ });
  assert.equal(c.view().stage, 'watch'); c.next(); assert.equal(c.view().stage, 'try');
  c.next(); assert.equal(c.view().stage, 'try'); // Next cannot skip an unfinished task
  c.tap('e4'); c.next(); assert.equal(c.view().stage, 'check');
  c.next(); assert.equal(c.view().stage, 'check'); // nor an unanswered question
  c.choose(right(c)); c.next();
  assert.deepEqual([c.view().stage, c.view().ticked, done], ['done', true, 1]);
  c.back(); c.next(); assert.equal(done, 1);
});

test('a reading lesson has no practice step', () => {
  const { c } = open({ ...L, tries: [] });
  c.next(); assert.equal(c.view().stage, 'check');
  c.back(); assert.equal(c.view().stage, 'watch');
});

test('Show me does not complete the topic, doing it yourself does', () => {
  let done = 0;
  const { c } = open(L, { onDone: () => done++ });
  c.next(); c.showMe(); assert.equal(c.view().shown, true);
  c.next(); c.choose(right(c)); c.next();
  assert.deepEqual([done, c.view().ticked], [0, false]);
  c.go('try'); c.tap('e4');
  assert.equal(done, 1);
});

test('a wrong answer is reported once and can be changed', () => {
  const missed = [];
  const { c } = open(L, { onMiss: i => missed.push(i) });
  c.go('check');
  const wrong = c.view().choices.indexOf('wrong');
  c.choose(wrong); c.choose(wrong);
  assert.deepEqual(missed, [0]);
  assert.deepEqual([c.view().correct, c.view().explain], [false, null]);
  c.choose(right(c));
  assert.deepEqual([c.view().correct, c.view().explain], [true, 'Because.']);
  c.choose(wrong); assert.equal(c.view().correct, true);
});

test('choices are shuffled each time a question is shown', () => {
  let next = 0;
  const values = [0.9, 0.9, 0, 0];
  const { c } = open(L, { random: () => values[next++ % values.length] });
  c.go('check'); const first = c.view().choices.join();
  c.go('check'); assert.notEqual(c.view().choices.join(), first);
});

test('hint after two wrong tries; nothing after destroy', () => {
  let changes = 0;
  const { c } = open(L, { onChange: () => changes++ });
  c.next(); c.tap('a1'); assert.equal(c.view().hintAllowed, false);
  c.hint(); assert.equal(c.view().hint, null);
  c.tap('a2'); assert.equal(c.view().hintAllowed, true);
  c.hint(); assert.equal(c.view().hint.square, sq('e4'));
  c.destroy();
  const before = changes;
  c.tap('e4'); c.next(); c.back(); c.restart(); c.showMe(); c.playAll(); c.choose(0);
  assert.equal(changes, before);
});

test('a watch step shows the position, then plays its move', () => {
  const { c, time } = open(moving);
  assert.equal(c.view().position.board[sq('e2')], 'P');
  assert.deepEqual(c.view().marks, [sq('e4')]);
  assert.deepEqual(c.view().arrows, [[sq('e2'), sq('e4')]]);
  time.tick();
  assert.equal(c.view().position.board[sq('e4')], 'P');
  assert.deepEqual(c.view().lastMove, { from: sq('e2'), to: sq('e4') });
});

test('Play all walks through the watch steps and stops at the last one', () => {
  const { c, time } = open(moving);
  c.playAll(); assert.equal(c.view().playing, true);
  for (let i = 0; i < 10 && time.tick(); i++);
  assert.deepEqual([c.view().stage, c.view().index, c.view().playing], ['watch', 2, false]);
  c.playAll(); assert.equal(c.view().index, 0);
  c.next(); assert.equal(c.view().playing, false);
});

test('leaving while a timer is waiting: nothing happens afterwards', () => {
  let changes = 0;
  const { c, time } = open(moving, { onChange: () => changes++ });
  c.playAll(); c.destroy();
  const before = changes;
  assert.equal(time.size(), 0);
  assert.equal(changes, before);
});

test('tap a piece, tap a square; the reply is played after a pause', () => {
  const { c, time } = open(moving);
  c.go('try');
  c.tap('e2'); assert.equal(c.view().selected, sq('e2'));
  assert.ok(c.view().targets.some(t => t.square === sq('e4')));
  c.tap('e4');
  assert.equal(c.view().position.board[sq('e7')], null); // the reply waits
  assert.equal(c.movable('e1'), false);
  c.tap('e1'); assert.equal(c.view().selected, null); // fast taps are ignored
  time.tick();
  assert.equal(c.view().position.board[sq('e7')], 'k');
  c.drop('e4', 'e5');
  assert.equal(c.view().taskDone, true);
});

test('moving to another stage drops a waiting reply', () => {
  let changes = 0;
  const { c, time } = open(moving, { onChange: () => changes++ });
  c.go('try'); c.drop('e2', 'e4');
  c.go('check');
  assert.equal(time.size(), 0);
  assert.equal(c.view().stage, 'check');
});

test('Start again resets the task', () => {
  const { c, time } = open(moving);
  c.go('try'); c.drop('e2', 'e4'); c.restart();
  assert.equal(time.size(), 0);
  assert.equal(c.view().position.board[sq('e2')], 'P');
});

test('Show me plays the answer move by move', () => {
  const { c, time } = open(moving);
  c.go('try'); c.showMe();
  assert.equal(c.view().position.board[sq('e4')], 'P');
  assert.equal(c.view().position.board[sq('e7')], null);
  for (let i = 0; i < 10 && time.tick(); i++);
  assert.equal(c.view().position.board[sq('e5')], 'P');
  assert.equal(c.view().taskDone, true);
});

test('a promotion waits for the chosen piece', () => {
  const task = { goal: 'move', fen: '8/P3k3/8/8/8/8/8/4K3 w - -', say: 's', accept: ['a7a8q'], wrong: 'Try another piece.' };
  const { c } = open({ ...L, tries: [task] });
  c.go('try'); c.drop('a7', 'a8');
  assert.equal(c.view().pending.color, 'w');
  c.promote(null); assert.equal(c.view().pending, null);
  c.drop('a7', 'a8'); c.promote('N');
  assert.deepEqual(c.view().feedback, { kind: 'not-it', guard: null, say: 'Try another piece.' });
  c.drop('a7', 'a8'); c.promote('Q');
  assert.equal(c.view().taskDone, true);
});

test('a task is shown from the side that has to play it, and stays that way', () => {
  const task = { goal: 'move', fen: '4k3/8/8/8/3pP3/8/8/4K3 b - e3', say: 's', accept: ['d4e3'] };
  const { c } = open({ ...L, tries: [task] });
  assert.equal(c.view().orientation, 'w');
  c.go('try'); assert.equal(c.view().orientation, 'b');
  c.move('d4e3'); assert.equal(c.view().orientation, 'b');
  const other = open(moving).c; other.go('try'); other.drop('e2', 'e4');
  assert.equal(other.view().orientation, 'w');
});

test('shuffle keeps the same items', () => {
  const list = [1, 2, 3, 4];
  const out = shuffle(list, () => 0);
  assert.deepEqual([...out].sort(), [1, 2, 3, 4]);
  assert.notDeepEqual(out, [1, 2, 3, 4]);
  assert.deepEqual(list, [1, 2, 3, 4]);
});
