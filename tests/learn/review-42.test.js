import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen, squareIndex } from '../../src/engine/index.js';
import { loadLesson, topics } from '../../src/learn/catalog.js';
import { createLessonController } from '../../src/learn/lesson.js';
import { feedbackText } from '../../src/screens/learn/feedback.js';
import { finalPosition } from '../../src/learn/watch.js';

// The board a question is shown with.
const boardOf = (lesson, check) => finalPosition(check.fen ? check : lesson.watch.at(-1));
const isDark = s => ((s % 8) + (s >> 3)) % 2 === 0;

test('a question about a dark bishop shows a dark bishop', async () => {
  const lesson = await loadLesson('bishop-knight-mate');
  const check = lesson.checks.find(c => /dark squares/.test(c.question));
  const bishop = boardOf(lesson, check).board.indexOf('B');
  assert.ok(isDark(bishop), 'the board shows a light bishop');
});

test('the queen question does not show the position its answer would spoil', async () => {
  const lesson = await loadLesson('queen-mate');
  const check = lesson.checks.find(c => /good place for the queen/.test(c.question));
  assert.equal(boardOf(lesson, check).board[squareIndex('g6')], null);
});

test('after the first move of a mate in two, the advice is about the second', async () => {
  let found = 0;
  for (const topic of topics().filter(t => t.file)) {
    const lesson = await loadLesson(topic.id);
    for (const task of lesson.tries.filter(t => t.goal === 'mate' && t.moves === 2)) {
      assert.ok(task.wrongLater && task.wrongLater !== task.wrong, `${topic.id}: ${task.say}`);
      found += 1;
    }
  }
  assert.ok(found >= 5);
});

test('the second-move advice appears after a wrong second move', async () => {
  const lesson = await loadLesson('two-rooks');
  const task = lesson.tries[1];
  const waiting = [];
  const schedule = run => { waiting.push(run); return () => {}; };
  const c = createLessonController(lesson, { schedule, random: () => 0 });
  c.go('try'); c.showMe(); c.next(); // past the first task
  waiting.length = 0;
  c.move('b1c1');
  assert.equal(feedbackText(c.view().feedback, task), task.wrong);
  c.move('b1b7'); // the right first move; Black replies
  while (waiting.length) waiting.shift()();
  c.move('a6a1'); // not mate
  assert.equal(feedbackText(c.view().feedback, task), task.wrongLater);
});

test('wording a beginner could misread is gone', async () => {
  const london = (await loadLesson('d4-openings')).tries[1];
  assert.match(london.wrong, /^The order is d4, Bf4, e3/);
  const ruy = (await loadLesson('e4-openings')).tries[1];
  assert.doesNotMatch(ruy.say, /asks the bishop/);
  const knight = (await loadLesson('bishop-knight-mate')).checks[1];
  assert.doesNotMatch(knight.explain, /other side/);
});

test('method demonstrations say that they are not the quickest way', async () => {
  for (const id of ['two-rooks', 'queen-mate']) {
    const { watch } = await loadLesson(id);
    assert.ok(watch.some(step => /not always the quickest/.test(step.say)), id);
  }
});
