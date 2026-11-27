// One lesson: it draws what the lesson controller says.
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { applyThemeColours } from '../../board/2d/pieces.js';
import { findTopic, nextTopic, loadLesson } from '../../learn/catalog.js';
import { createLessonController } from '../../learn/lesson.js';
import { fill } from '../../shared/fill.js';
import text from '../../../content/learn-ui.js';
import { promotionQuestion } from '../promotion.js';
import {
  createLessonBoard, loadLessonTheme, spokenMove, pieceName,
} from './lesson-board.js';
import { createChoices } from './choices.js';

// Which buttons each part of a lesson shows, in order.
const CONTROLS = {
  watch: ['back', 'next', 'playAll', 'restart'],
  try: ['back', 'next', 'hint', 'showMe', 'restart'],
  check: ['back', 'next'],
  done: ['back', 'nextTopic', 'library', 'practise', 'again'],
};

// The sentence under the board after a try.
function feedbackText(feedback, task) {
  if (!feedback) return '';
  const words = text.lesson.feedback;
  const { kind, guard, say } = feedback;
  if (say) return say;
  if (kind === 'guarded') return fill(words.guarded, { piece: pieceName(guard) });
  if (task.goal === 'tap') {
    if (kind === 'right') return words.tapRight;
    if (kind === 'not-it') return words.tapWrong;
  }
  return words[kind];
}

export function lessonScreen(root, context, id) {
  const { go, progress } = context;
  const words = text.lesson;
  const topic = findTopic(id);
  const following = nextTopic(id);
  let controller = null;
  let board = null;
  let dialog = null;
  let theme = null;
  let asked = null;
  let spoken = '';
  let hasTries = false;
  let gone = false;

  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  const toLibrary = () => go('learn');

  const buttons = {
    back: button(words.back, () => controller.back()),
    next: button(words.next, () => controller.next(), 'main'),
    playAll: button(words.playAll, () => controller.playAll()),
    hint: button(words.hint, () => controller.hint()),
    showMe: button(words.showMe, () => controller.showMe()),
    restart: button(words.restart, () => controller.restart()),
    nextTopic: button(words.nextTopic, () => go(`learn/${following.id}`), 'main'),
    library: button(words.library, toLibrary),
    practise: button(words.practise, () => controller.go('try')),
    again: button(words.again, () => controller.restart()),
  };

  const stage = el('p', { class: 'lesson-stage' });
  const say = el('p', { class: 'lesson-say', role: 'status' });
  const feedback = el('p', { class: 'lesson-feedback', role: 'status' });
  const moved = el('p', { class: 'read-aloud', 'aria-live': 'polite' });
  const choices = createChoices(i => controller.choose(i));
  const slot = el('div', { class: 'board-slot' });
  const controls = el('div', { class: 'lesson-controls' });
  const body = el('div', { class: 'lesson-body' },
    el('p', { class: 'lesson-loading' }, words.loading));
  const page = el('div', { class: 'lesson' },
    el('header', { class: 'lesson-head' },
      button(words.library, toLibrary, 'small'),
      el('div', {},
        el('p', { class: 'lesson-number' }, fill(words.topic, topic)),
        el('h1', {}, topic.title))),
    body);
  root.append(page);

  async function askPromotion(color) {
    dialog?.close();
    const current = showDialog({
      ...promotionQuestion(color, theme),
      onCreate: element => applyThemeColours(element, theme),
    });
    dialog = current;
    const letter = await current.result;
    if (dialog === current) dialog = null;
    controller.promote(letter);
  }

  function update() {
    if (!controller) return;
    const view = controller.view();
    const { task } = view;
    board.draw({ ...view, orientation: task?.side ?? 'w' });

    const shownStage = words.stages[view.stage];
    stage.textContent = view.stage === 'done' ? shownStage
      : fill(words.step, { stage: shownStage, index: view.index + 1, total: view.total });
    let line = view.say;
    if (view.stage === 'done') line = view.ticked ? words.finished : words.unfinished;
    if (say.textContent !== line) say.textContent = line;
    const answer = feedbackText(view.feedback, task);
    if (feedback.textContent !== answer) feedback.textContent = answer;
    const move = spokenMove(view);
    if (move !== spoken) {
      spoken = move;
      moved.textContent = move;
    }
    choices.update(view);

    const names = CONTROLS[view.stage].filter(name =>
      (name !== 'nextTopic' || following)
      && (name !== 'practise' || (hasTries && !view.ticked)));
    // Only a change of stage rebuilds the row, so buttons keep their places.
    if (controls.dataset.row !== names.join()) {
      controls.dataset.row = names.join();
      controls.replaceChildren(...names.map(name => buttons[name]));
    }
    buttons.back.disabled = !view.canBack;
    buttons.next.disabled = !view.canNext;
    buttons.playAll.textContent = view.playing ? words.stop : words.playAll;
    buttons.hint.disabled = !view.hintAllowed;
    buttons.showMe.disabled = view.taskDone;

    if (view.pending) {
      if (view.pending !== asked) {
        asked = view.pending;
        askPromotion(view.pending.color);
      }
    } else asked = null;
  }

  function failed() {
    body.replaceChildren(
      el('p', { class: 'lesson-failed', role: 'alert' }, words.failed),
      button(words.library, toLibrary, 'main'));
  }

  async function open() {
    let lesson = null;
    try {
      [lesson, theme] = await Promise.all([loadLesson(id), loadLessonTheme()]);
    } catch { /* shown as a lesson that could not load */ }
    if (gone) return;
    if (!lesson || !theme) return failed();
    hasTries = lesson.tries.length > 0;
    body.replaceChildren(
      el('div', { class: 'lesson-board' }, slot),
      el('div', { class: 'lesson-side' },
        controls, stage, say, choices.element, feedback, moved));
    board = createLessonBoard(slot, theme, {
      tap: name => controller.tap(name),
      select: name => controller.select(name),
      drop: (from, to) => controller.drop(from, to),
      movable: name => controller.movable(name),
    });
    controller = createLessonController(lesson, {
      onChange: update,
      onMiss: check => progress.miss(id, check),
      onDone: () => progress.markDone(id),
    });
    update();
  }

  open();

  return () => {
    gone = true;
    dialog?.close();
    controller?.destroy();
    controller = null;
    board?.destroy();
  };
}
