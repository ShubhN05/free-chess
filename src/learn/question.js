// One multiple-choice question, with its choices shuffled.
import { shuffle } from './shuffle.js';

export function createQuestion(check, random = Math.random) {
  const order = shuffle(check.choices.map((_, i) => i), random);
  let chosen = null;
  const correct = () => (chosen === null ? null : order[chosen] === check.answer);

  return {
    view: () => ({
      question: check.question,
      choices: order.map(i => check.choices[i]),
      chosen,
      correct: correct(),
      // The explanation would give the answer away, so it waits.
      explain: correct() ? check.explain : null,
    }),
    // true or false, or null if the choice was ignored.
    choose(shown) {
      if (correct() || shown === chosen || order[shown] === undefined) return null;
      chosen = shown;
      return correct();
    },
  };
}
