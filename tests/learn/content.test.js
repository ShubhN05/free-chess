import test from 'node:test';
import assert from 'node:assert/strict';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { createTry } from '../../src/learn/goals.js';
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
