// One full study on screen: it draws what the study controller says.
import { Game } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { setUsable } from '../../shared/row.js';
import { fill } from '../../shared/fill.js';
import { findStudy, loadStudy } from '../../learn/catalog.js';
import { createStudy } from '../../learn/study.js';
import { createBotClient } from '../../bot/client.js';
import text from '../../../content/learn-ui.js';
import { createLessonBoard, loadLessonTheme, spokenMove } from './lesson-board.js';
import { studyFeedback, moveHeading, studyPrompt } from './study-words.js';

const PARTS = ['ideas', 'moves', 'game', 'test'];

export function studyScreen(root, context, id) {
  const { go, progress } = context;
  const words = text.study;
  const listed = findStudy(id);
  let controller = null;
  let board = null;
  let computer = null;
  let spoken = '';
  let drawn = {};
  let gone = false;

  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  const toLibrary = () => go('learn');
  const line = extra => el('p', { class: extra });

  const tabs = Object.fromEntries(PARTS.map(part => [part, el('button', {
    type: 'button', class: 'study-tab', onclick: () => controller.openPart(part),
  })]));
  // The arrows of the keyboard step through moves too, so their names are spoken.
  const steps = [['first', '|<'], ['back', '<'], ['next', '>'], ['last', '>|']].map(([name, sign]) => {
    const step = button(sign, () => controller[name](), name === 'next' ? 'main' : '');
    step.setAttribute('aria-label', words.steps[name]);
    return [name, step];
  });
  const buttons = Object.fromEntries(steps);
  buttons.retry = button(words.retry, () => controller.retry(), 'main');
  buttons.showAnswer = button(words.showAnswer, () => controller.showAnswer());
  buttons.mainLine = button(words.mainLine, () => {
    const view = controller.view();
    controller.goTo(null, view.allSides.find(side => side.id === view.side).at);
  }, 'small');

  const stage = line('lesson-stage');
  const heading = line('study-move');
  const say = el('p', { class: 'lesson-say', role: 'status' });
  const prompt = line('study-prompt');
  const feedback = el('p', { class: 'lesson-feedback', role: 'status' });
  const moved = el('p', { class: 'read-aloud', 'aria-live': 'polite' });
  const finished = line('study-finished');
  const sides = el('div', { class: 'study-sides' });
  const list = el('ol', { class: 'study-list' });
  const slot = el('div', { class: 'board-slot' });
  const controls = el('div', { class: 'study-steps' }, steps.map(([, step]) => step));
  const choices = el('div', { class: 'study-choices' }, buttons.retry, buttons.showAnswer);
  const body = el('div', { class: 'lesson-body' },
    el('p', { class: 'lesson-loading' }, text.lesson.loading));
  const nav = el('nav', { class: 'study-tabs', 'aria-label': words.parts });
  const page = el('div', { class: 'lesson study' },
    el('header', { class: 'lesson-head' },
      button(text.lesson.library, toLibrary, 'small'),
      el('div', {},
        el('p', { class: 'lesson-number' }, words.label),
        el('h1', {}, listed.title))),
    nav, body);
  root.append(page);

  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
    element.hidden = value === '';
  }

  // Rebuilt only when it changes, so that the keyboard focus stays put.
  function rebuild(name, element, value, build) {
    const key = JSON.stringify(value);
    if (drawn[name] === key) return;
    drawn[name] = key;
    const focused = [...element.querySelectorAll('button')].indexOf(document.activeElement);
    element.replaceChildren(...build());
    if (focused >= 0) element.querySelectorAll('button')[focused]?.focus();
  }

  function update() {
    if (!controller) return;
    const view = controller.view();
    board.draw(view);

    for (const { id: part, done } of view.parts) {
      const tab = tabs[part];
      const label = `${words.names[part]}${done ? ' ✓' : ''}`;
      if (tab.textContent !== label) tab.textContent = label;
      tab.setAttribute('aria-current', String(part === view.part));
    }
    const counted = fill(words.counts[view.part], view);
    setText(stage, view.sideTitle ? `${view.sideTitle} · ${counted}` : counted);
    setText(heading, moveHeading(view));
    setText(say, view.note);
    setText(prompt, studyPrompt(view));
    setText(feedback, studyFeedback(view));
    setText(finished, view.finished ? words.finished : '');

    rebuild('sides', sides, [view.sides, view.side, view.sideEnd], () => (view.side
      ? [view.sideEnd && el('p', { class: 'study-end' }, words.sideEnd), buttons.mainLine].filter(Boolean)
      : view.sides.map(item => button(item.title, () => controller.openSide(item.id), 'small gold'))));
    rebuild('list', list, view.moveList, () => view.moveList.map((item, i) => el('li', {},
      // White's moves carry the number.
      el('button', {
        type: 'button', class: item.side ? 'study-ply aside' : 'study-ply',
        'aria-current': String(item.current),
        onclick: () => controller.goTo(item.side, item.ply),
      }, item.text))));

    setUsable(buttons.first, view.canBack);
    setUsable(buttons.back, view.canBack);
    setUsable(buttons.next, view.canNext);
    setUsable(buttons.last, view.part !== 'test');
    // While a move is tried, the way back is "Try again".
    buttons.retry.hidden = !view.canRetry;
    buttons.showAnswer.hidden = !view.canShow;

    const move = spokenMove(view);
    if (move !== spoken) {
      spoken = move;
      moved.textContent = move;
    }
  }

  // What our computer would answer to a move the study says nothing about.
  async function askReply(moves) {
    const game = new Game();
    for (const uci of moves) {
      game.play({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4]?.toUpperCase() });
    }
    computer ??= createBotClient();
    const answer = await computer.think(game.toJSON(), 'hint');
    const { from, to, promotion } = answer?.move ?? {};
    return from ? `${from}${to}${(promotion ?? '').toLowerCase()}` : null;
  }

  function keys(event) {
    if (!controller || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest?.('input, select, textarea, dialog, .board-slot')) return;
    if (event.key === 'ArrowRight') controller.next();
    else if (event.key === 'ArrowLeft') controller.back();
    else return;
    event.preventDefault();
  }

  function failed() {
    body.replaceChildren(
      el('p', { class: 'lesson-failed', role: 'alert' }, text.lesson.failed),
      button(text.lesson.library, toLibrary, 'main'));
  }

  async function open() {
    let study = null;
    let theme = null;
    try {
      [study, theme] = await Promise.all([loadStudy(id), loadLessonTheme()]);
    } catch { /* shown as a lesson that could not load */ }
    if (gone) return;
    if (!study || !theme) return failed();
    nav.append(...PARTS.map(part => tabs[part]));
    body.replaceChildren(
      el('div', { class: 'lesson-board' }, slot),
      el('div', { class: 'lesson-side' },
        finished, stage, heading, say, prompt, feedback, choices, controls, sides, list, moved));
    board = createLessonBoard(slot, theme, {
      tap: name => controller.tap(name),
      select: name => controller.select(name),
      drop: (from, to) => controller.drop(from, to),
      movable: name => controller.movable(name),
    });
    controller = createStudy(study, {
      place: progress.place(id),
      alreadyDone: progress.isDone(id),
      askReply,
      onChange: update,
      onPlace: place => progress.savePlace(id, place),
      onMiss: index => progress.miss(id, index),
      onDone: () => progress.markDone(id),
    });
    document.addEventListener('keydown', keys);
    update();
  }

  open();

  return () => {
    gone = true;
    document.removeEventListener('keydown', keys);
    controller?.destroy();
    controller = null;
    computer?.destroy();
    board?.destroy();
    drawn = {};
  };
}
