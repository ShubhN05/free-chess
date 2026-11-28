import test from 'node:test';
import assert from 'node:assert/strict';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { createTry } from '../../src/learn/goals.js';
import { findMove, uciOf } from '../../src/learn/moves.js';
import { parseFen, applyMove, legalMoves, isDeadPosition, inCheck } from '../../src/engine/index.js';
import { seeded } from '../helpers.js';

// This also proves that every star can be reached and every mate exists.
test('every practice task in every lesson can be finished', async () => {
  for (const topic of topics().filter(t => t.file)) {
    const lesson = await loadLesson(topic.id);
    assert.ok(lesson, topic.id);
    for (const [i, task] of lesson.tries.entries()) {
      // Mate tasks pick replies by chance, so try several.
      for (let seed = 0; seed < (task.goal === 'mate' ? 6 : 1); seed++) {
        const attempt = createTry(task, { random: seeded(seed) });
        const label = `${topic.id}, task ${i + 1}`;
        for (let step = 0; step < 40 && !attempt.done(); step++) {
          const [next] = attempt.solve();
          assert.ok(next, `${label}: no way forward`);
          const result = task.goal === 'tap' ? attempt.tap(next) : attempt.move(next);
          assert.ok(result.ok, `${label}: ${next} was refused`);
        }
        assert.ok(attempt.done(), `${label}: not finished`);
      }
    }
  }
});

const READING = ['white-first', 'history', 'manners-clocks', 'ratings', 'titles', 'repertoire',
  'studying-games', 'preparing-openings', 'time-management', 'tournament-mindset'];
const WRITTEN = Array.from({ length: 78 }, (_, i) => i + 1);

test('the lessons of this part are written', () => {
  for (const topic of topics().filter(t => WRITTEN.includes(t.number))) {
    assert.ok(topic.file, `${topic.number} ${topic.title}`);
  }
});

test('every lesson has enough to watch, try and answer', async () => {
  for (const topic of topics().filter(t => t.file)) {
    const { watch, tries, checks } = await loadLesson(topic.id);
    // Openings lessons walk through many openings, so they may be longer.
    const [steps, letters] = topic.section === 'openings' ? [16, 240] : [8, 170];
    assert.ok(watch.length >= 3 && watch.length <= steps, `${topic.id}: ${watch.length} watch steps`);
    if (READING.includes(topic.id)) assert.equal(tries.length, 0, topic.id);
    else assert.ok(tries.length >= 1 && tries.length <= 3, `${topic.id}: ${tries.length} tries`);
    assert.ok(checks.length >= 2, `${topic.id}: ${checks.length} questions`);
    for (const { say } of [...watch, ...tries])
      assert.ok(say.length <= letters, `${topic.id}: ${say.length} letters: ${say}`);
  }
});

test('getting out of check accepts every way there is', async () => {
  for (const task of (await loadLesson('check')).tries) {
    const all = legalMoves(parseFen(task.fen)).map(uciOf);
    assert.deepEqual([...task.accept].sort(), all.sort(), task.say);
  }
});

test('the draw tasks really leave a position nobody can win', async () => {
  for (const task of (await loadLesson('draws')).tries) {
    const position = parseFen(task.fen);
    for (const uci of task.accept)
      assert.ok(isDeadPosition(applyMove(position, findMove(position, uci))), task.say);
  }
});

test('the stalemate tasks each have a move that stalemates', async () => {
  for (const task of (await loadLesson('stalemate')).tries) {
    const position = parseFen(task.fen);
    const stalemates = legalMoves(position).filter(move => {
      const after = applyMove(position, move);
      return !inCheck(after) && legalMoves(after).length === 0;
    });
    assert.ok(stalemates.length > 0, task.say);
  }
});
