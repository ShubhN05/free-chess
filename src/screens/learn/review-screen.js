// A review sitting: the missed questions that are due today.
import { el } from '../../shared/dom.js';
import { findTopic, findStudy, loadLesson } from '../../learn/catalog.js';
import { createReview } from '../../learn/review.js';
import { fill } from '../../shared/fill.js';
import text from '../../../content/learn-ui.js';
import { createLessonBoard, loadLessonTheme } from './lesson-board.js';
import { createChoices } from './choices.js';
import { setRow, setUsable } from '../../shared/row.js';

const NO_QUESTION = { choices: [], chosen: null, correct: null, explain: null };

export function reviewScreen(root, context) {
  const { go, progress } = context;
  const words = text.review;
  let review = null;
  let board = null;
  let gone = false;

  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  const toLibrary = () => go('learn');

  const count = el('p', { class: 'lesson-stage' });
  const from = el('p', { class: 'review-from' });
  const say = el('p', { class: 'lesson-say', role: 'status' }, text.lesson.loading);
  const choices = createChoices(i => review?.choose(i));
  const next = button(text.lesson.next, () => review?.next(), 'main');
  const openTopic = button(words.open, () => go(`learn/${review.view().topicId}`));
  const done = button(text.lesson.library, toLibrary, 'main');
  const slot = el('div', { class: 'board-slot' });
  const boardColumn = el('div', { class: 'lesson-board' }, slot);
  const controls = el('div', { class: 'lesson-controls' });
  const side = el('div', { class: 'lesson-side' }, count, from, say, choices.element, controls);
  const body = el('div', { class: 'lesson-body' }, boardColumn, side);
  boardColumn.hidden = true;
  choices.update(NO_QUESTION);
  root.append(el('div', { class: 'lesson' },
    el('header', { class: 'lesson-head' },
      button(text.lesson.library, toLibrary, 'small'),
      el('h1', {}, words.title)),
    body));

  function update() {
    if (!review) return;
    const view = review.view();
    const asking = view.stage === 'ask';
    boardColumn.hidden = !(asking && view.position);
    body.classList.toggle('alone', boardColumn.hidden);
    if (!boardColumn.hidden) board.draw({ position: view.position });
    count.textContent = asking
      ? fill(words.count, { index: view.index + 1, total: view.total }) : '';
    from.textContent = asking
      ? fill(words.topic, { title: (findTopic(view.topicId) ?? findStudy(view.topicId)).title }) : '';
    let line = view.question ?? text.lesson.loading;
    if (view.stage === 'empty') line = words.empty;
    if (view.stage === 'summary') line = `${fill(words.summary, view)} ${words.again}`;
    if (say.textContent !== line) say.textContent = line;
    choices.update(asking ? view : NO_QUESTION);
    setUsable(next, view.correct === true);
    // Rebuilt only when the page changes kind, so buttons keep their places.
    if (controls.dataset.row !== String(asking)) {
      controls.dataset.row = String(asking);
      setRow(controls, asking ? [next, openTopic] : [done]);
    }
  }

  async function open() {
    let theme = null;
    try {
      theme = await loadLessonTheme();
    } catch { /* the page says it could not load */ }
    if (gone) return;
    if (!theme) {
      say.textContent = text.lesson.failed;
      controls.replaceChildren(done);
      return;
    }
    board = createLessonBoard(slot, theme);
    review = createReview({
      progress,
      load: loadLesson,
      exists: id => Boolean(findTopic(id)?.file || findStudy(id)),
      onChange: update,
    });
    update();
  }

  open();

  return () => {
    gone = true;
    review?.destroy();
    review = null;
    board?.destroy();
  };
}
