// One review sitting: the questions that are due, one at a time. No screen code.
import { createQuestion } from './question.js';
import { finalPosition } from './watch.js';

export function createReview({
  progress, load, exists = () => true, random, onChange = () => {},
}) {
  const queue = [];
  let loading = true;
  let index = 0;
  let question = null;
  let counted = false; // only the first answer to a question counts
  let right = 0;
  let destroyed = false;

  function ask() {
    counted = false;
    question = index < queue.length ? createQuestion(queue[index].data, random) : null;
  }

  async function collect() {
    const lessons = new Map();
    for (const { topicId, check } of progress.due()) {
      if (!exists(topicId)) {
        progress.forget(topicId, check);
        continue;
      }
      if (!lessons.has(topicId)) lessons.set(topicId, await load(topicId));
      if (destroyed) return;
      const lesson = lessons.get(topicId);
      // A lesson that cannot load now (no connection, say) waits for next time.
      if (!lesson) continue;
      const data = lesson.checks[check];
      if (!data) {
        progress.forget(topicId, check);
        continue;
      }
      const board = data.fen ? data : lesson.watch?.at(-1);
      queue.push({ topicId, check, data, position: board ? finalPosition(board) : null });
    }
    loading = false;
    ask();
    onChange();
  }

  return {
    ready: collect(),

    view() {
      if (loading) return { stage: 'loading' };
      if (queue.length === 0) return { stage: 'empty' };
      if (!question) return { stage: 'summary', total: queue.length, right };
      const { topicId, position } = queue[index];
      return {
        stage: 'ask', index, total: queue.length, topicId, position, ...question.view(),
      };
    },

    choose(shown) {
      if (destroyed || !question) return;
      const result = question.choose(shown);
      if (result === null) return;
      if (!counted) {
        counted = true;
        progress.answer(queue[index].topicId, queue[index].check, result);
        if (result) right += 1;
      }
      onChange();
    },

    next() {
      if (destroyed || !question?.view().correct) return;
      index += 1;
      ask();
      onChange();
    },

    destroy() {
      destroyed = true;
    },
  };
}
