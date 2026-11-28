import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen, applyMove, legalMoves, inCheck } from '../../src/engine/index.js';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { findMove } from '../../src/learn/moves.js';
import { gains } from './material.js';

const tactics = () => topics().filter(t => t.section === 'tactics');

test('all thirteen tactics lessons are written and load', async () => {
  assert.equal(tactics().length, 13);
  for (const topic of tactics()) assert.ok(await loadLesson(topic.id), topic.id);
});

// A task must not refuse a move that is as good as the one it asks for.
test('in "find the move" tasks only the accepted moves win that much', async () => {
  for (const topic of tactics()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => t.goal === 'move')) {
      const list = gains(parseFen(task.fen), 5);
      const accepted = list.filter(m => task.accept.includes(m.move));
      const refused = list.filter(m => !task.accept.includes(m.move));
      assert.equal(accepted.length, task.accept.length, `${topic.id}: ${task.say}`);
      const least = Math.min(...accepted.map(m => m.gain));
      assert.ok(least >= 2, `${topic.id}: gains only ${least}: ${task.say}`);
      assert.ok(refused[0].gain < least,
        `${topic.id}: ${refused[0].move} also gains ${refused[0].gain}: ${task.say}`);
    }
  }
});

test('in "play the line" tasks every move of the learner is the only best one', async () => {
  for (const topic of tactics()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => t.goal === 'line')) {
      let position = parseFen(task.fen);
      for (const [i, move] of task.line.entries()) {
        if (position.turn === task.side) {
          const [best, second] = gains(position, Math.max(3, 5 - i));
          assert.equal(best.move, move, `${topic.id}: best is ${best.move}, ${best.gain}`);
          assert.ok(!second || second.gain < best.gain,
            `${topic.id}: ${second?.move} is as good as ${move} (${best.gain})`);
        }
        position = applyMove(position, findMove(position, move));
      }
    }
  }
});

test('a two-move mate has no mate in one, and says what to do after the first move', async () => {
  // Judged by the rules engine: the material search sees further than one move.
  const mates = position => legalMoves(position).some(move => {
    const after = applyMove(position, move);
    return inCheck(after) && legalMoves(after).length === 0;
  });
  for (const topic of tactics()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => t.goal === 'mate' && t.moves === 2)) {
      assert.equal(mates(parseFen(task.fen)), false, `${topic.id}: ${task.say}`);
      assert.ok(task.wrongLater && task.wrongLater !== task.wrong, topic.id);
    }
  }
});
