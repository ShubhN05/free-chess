import test from 'node:test';
import assert from 'node:assert/strict';
import { createTry } from '../../src/learn/goals.js';
import { createLessonController } from '../../src/learn/lesson.js';
import { loadLesson } from '../../src/learn/catalog.js';
import { feedbackText } from '../../src/screens/learn/feedback.js';
import { setRow } from '../../src/shared/row.js';

const open = (lesson, options) => createLessonController(lesson, { schedule: () => () => {}, ...options });
const tapTask = { goal: 'tap', fen: '8/8/8/8/8/8/8/8 w - -', say: 's', squares: ['e4'] };
const lessonWith = task => ({
  id: 'x',
  watch: [{ fen: tapTask.fen, say: 'Look.' }],
  tries: [task],
  checks: [{ question: 'Q?', choices: ['a', 'b'], answer: 0, explain: 'E.' }],
});

test('a stalemating answer to a mate task is called stalemate', async () => {
  const { tries: [first, second] } = await loadLesson('stalemate');
  for (const [task, move] of [[first, 'f2f7'], [second, 'b1b6']]) {
    const result = createTry(task).move(move);
    assert.deepEqual([result.ok, result.reason], [false, 'stalemate'], move);
  }
  assert.equal(createTry(first).move('f2h2').reason, 'not-it');
  const c = open(lessonWith(first));
  c.go('try'); c.move('f2f7');
  assert.match(feedbackText(c.view().feedback, first), /stalemate/i);
});

test('a wrong check is never told it was not a check', async () => {
  const { tries: [first] } = await loadLesson('stalemate');
  const c = open(lessonWith(first));
  c.go('try'); c.move('f2h2'); // gives check, but is not mate
  assert.doesNotMatch(feedbackText(c.view().feedback, first), /must be in check/i);
});

test('a hint names its squares in words', async () => {
  const c = open(lessonWith(tapTask));
  c.go('try'); c.tap('a1'); c.tap('a2'); c.hint();
  assert.equal(feedbackText(c.view().feedback, tapTask), 'Hint: tap e4.');
  const move = { goal: 'move', fen: '4k3/8/8/8/8/8/4P3/4K3 w - -', say: 's', accept: ['e2e4'], hint: 'Two squares.' };
  const m = open(lessonWith(move));
  m.go('try'); m.move('e2e3'); m.move('e2e3'); m.hint();
  assert.equal(feedbackText(m.view().feedback, move), 'Two squares. Hint: move from e2 to e4.');
});

test('a topic finished earlier still counts as finished', () => {
  const c = open(lessonWith(tapTask), { alreadyDone: true });
  c.go('try'); c.showMe(); c.go('done');
  assert.equal(c.view().ticked, true);
  assert.equal(open(lessonWith(tapTask)).view().ticked, false);
});

test('wrong-answer lines hold for any wrong move', async () => {
  const values = (await loadLesson('piece-values')).tries[1];
  assert.doesNotMatch(values.wrong, /^Giving/); // also shown for moves that take nothing
  const promotion = (await loadLesson('promotion')).tries[0];
  assert.match(promotion.wrong, /pawn/i); // also shown for king moves
});

test('castling: only the king may not cross an attacked square', async () => {
  const { watch } = await loadLesson('castling');
  const line = watch.find(step => /attacked square/.test(step.say)).say;
  assert.match(line, /king may not .*cross an attacked square/i);
});

// A row of buttons, without a browser.
const fakeButton = (name, { usable = true, main = false } = {}) => ({
  name,
  focused: 0,
  focus() { this.focused += 1; },
  getAttribute: () => String(!usable),
  classList: { contains: c => main && c === 'main' },
});
const fakeRow = children => ({
  children,
  contains(node) { return this.children.includes(node); },
  replaceChildren(...next) { this.children = next; },
});

test('changing the buttons keeps the keyboard where it was', () => {
  const [back, next, hint] = ['back', 'next', 'hint'].map(name => fakeButton(name));
  const row = fakeRow([back, next]);
  setRow(row, [back, next, hint], next);
  assert.deepEqual([row.children.length, next.focused], [3, 1]);
});

test('if the focused button goes away, the main one takes over', () => {
  const gone = fakeButton('gone');
  const back = fakeButton('back');
  const onward = fakeButton('onward', { main: true });
  setRow(fakeRow([gone]), [back, onward], gone);
  assert.deepEqual([back.focused, onward.focused], [0, 1]);
  const off = fakeButton('off', { usable: false, main: true });
  const usable = fakeButton('usable');
  setRow(fakeRow([gone]), [off, usable], gone);
  assert.deepEqual([off.focused, usable.focused], [0, 1]);
});

test('the keyboard is not pulled in from elsewhere', () => {
  const back = fakeButton('back', { main: true });
  setRow(fakeRow([]), [back], fakeButton('board'));
  assert.equal(back.focused, 0);
});
