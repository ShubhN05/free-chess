import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFen, applyMove, toFen } from '../../src/engine/index.js';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { findMove } from '../../src/learn/moves.js';

// What the Lichess endgame tablebase said about each position when the lessons
// were written: the result for the side to move, and the moves that keep it.
const TABLE = JSON.parse(readFileSync('tests/learn/endgame-tablebase.json', 'utf8'));
const keyOf = position => toFen(position).split(' ').slice(0, 4).join(' ');
const endgames = () => topics().filter(t => t.section === 'endgames');
const movesOf = step => step.line ?? (step.move ? [step.move] : []);

test('all nine endgame lessons are written and load', async () => {
  assert.equal(endgames().length, 9);
  for (const topic of endgames()) assert.ok(await loadLesson(topic.id), topic.id);
});

test('every answer a task accepts keeps the win or the draw', async () => {
  let checked = 0;
  for (const topic of endgames()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => t.goal !== 'tap')) {
      assert.ok(['move', 'line'].includes(task.goal), topic.id);
      let position = parseFen(task.fen);
      const side = task.side ?? position.turn;
      for (const move of task.goal === 'line' ? task.line : [null]) {
        if (position.turn === side && position.board.filter(Boolean).length <= 7) {
          const known = TABLE[keyOf(position)];
          assert.ok(known, `${topic.id}: ${task.say}: position not recorded`);
          assert.notEqual(known.result, 'loss', `${topic.id}: ${task.say}`);
          for (const answer of move ? [move] : task.accept) {
            assert.ok(known.keep.includes(answer), `${topic.id}: ${answer} spoils the result`);
            checked += 1;
          }
        }
        if (move) position = applyMove(position, findMove(position, move));
      }
    }
  }
  assert.ok(checked > 20, `${checked}`);
});

// A demonstration may show a losing side's move, but a side that stands to win
// or draw must never be shown spoiling it.
test('no demonstration throws a result away', async () => {
  for (const topic of endgames()) {
    for (const step of (await loadLesson(topic.id)).watch) {
      let position = parseFen(step.fen);
      for (const move of movesOf(step)) {
        if (position.board.filter(Boolean).length <= 7) {
          const known = TABLE[keyOf(position)];
          assert.ok(known, `${topic.id}: ${step.say}: position not recorded`);
          if (known.result !== 'loss') {
            assert.ok(known.keep.includes(move), `${topic.id}: ${move} in "${step.say}"`);
          }
        }
        position = applyMove(position, findMove(position, move));
      }
    }
  }
});

// Where a task says there is only one way, there is.
test('tasks that promise a single answer have a single answer', async () => {
  let single = 0;
  for (const topic of endgames()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => /\bonly\b/i.test(t.say))) {
      assert.deepEqual(TABLE[keyOf(parseFen(task.fen))].keep, [...task.accept].sort(), `${topic.id}: ${task.say}`);
      single += 1;
    }
  }
  assert.ok(single >= 4, `${single}`);
});
