// The answers of a question, and what is said about the one picked.
import { el } from '../../shared/dom.js';
import { setRow } from '../../shared/row.js';
import text from '../../../content/learn-ui.js';

export function createChoices(onChoose) {
  const list = el('div', { class: 'answers', role: 'group' });
  const verdict = el('p', { class: 'verdict', role: 'status' });
  const element = el('div', { class: 'question' }, list, verdict);
  let shown = '';
  let buttons = [];

  return {
    element,
    update({ choices, chosen, correct, explain }) {
      element.hidden = choices.length === 0;
      // Rebuilt only for a new question, so the keyboard focus stays put.
      const key = JSON.stringify(choices);
      if (key !== shown) {
        shown = key;
        buttons = choices.map((choice, i) => el('button', {
          type: 'button', class: 'answer', onclick: () => onChoose(i),
        }, choice));
        setRow(list, buttons);
      }
      buttons.forEach((button, i) => {
        button.classList.toggle('right', i === chosen && correct === true);
        button.classList.toggle('missed', i === chosen && correct === false);
        button.setAttribute('aria-pressed', String(i === chosen));
        button.setAttribute('aria-disabled', String(correct === true));
      });
      const { answerRight, answerWrong } = text.lesson;
      const message = correct === null ? ''
        : correct ? `${answerRight} ${explain}` : answerWrong;
      if (verdict.textContent !== message) verdict.textContent = message;
    },
  };
}
