// Choosing how to play.
import { Game } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { newGameId } from '../../shared/storage.js';
import { resolveColour } from './setup-model.js';
import {
  TIME_CHOICES, LIMITS, cleanCustom, controlFor, newClockState,
} from '../../shared/time-controls.js';
import text from '../../../content/play.js';

export function setupScreen(root, context) {
  const { store } = context;
  const words = text.setup;
  const choice = store.loadChoice();
  const clock = store.loadTime();
  let dialog = null;

  // A set of radio buttons drawn as large tiles. `options` is [value, label, hint].
  function tiles(name, label, options, extra = '', target = choice, save = store.saveChoice) {
    return el('fieldset', { class: `tiles ${extra}`.trim() },
      el('legend', {}, label),
      options.map(([value, title, description]) => {
        const input = el('input', { type: 'radio', name, value });
        input.checked = target[name] === value;
        input.addEventListener('change', () => {
          target[name] = value;
          save(target);
          showOptions();
        });
        return el('label', { class: 'choice' }, input,
          el('b', {}, title), description && el('span', {}, description));
      }));
  }

  const turn = el('input', { type: 'checkbox' });
  turn.checked = store.loadSettings().autoFlip;
  turn.addEventListener('change', () => store.saveSettings({ autoFlip: turn.checked }));

  const friendOptions = el('label', { class: 'check' }, turn, el('span', {}, words.autoFlip));
  const computerOptions = el('div', { class: 'computer-options' },
    tiles('level', words.level, Object.entries(words.levels)
      .map(([value, title]) => [value, title, words.levelHints[value]]), 'row five'),
    tiles('colour', words.yourColour, Object.entries(words.colours), 'row'));

  // Your own minutes and seconds. What is typed is tidied when you leave the box.
  function number(name, label) {
    const [least, most] = LIMITS[name];
    const input = el('input', {
      type: 'number', min: least, max: most, step: 1, inputmode: 'numeric', value: clock[name],
    });
    input.addEventListener('change', () => {
      Object.assign(clock, cleanCustom({ ...clock, [name]: input.value }));
      input.value = clock[name];
      store.saveTime(clock);
    });
    return el('label', {}, el('span', {}, label), input);
  }

  const custom = el('div', { class: 'custom-time' },
    number('minutes', words.minutes), number('increment', words.increment));
  const clockHelp = el('p', { class: 'clock-help' }, words.clockHelp);
  const timeOptions = el('div', { class: 'time-options' },
    tiles('choice', words.clock, TIME_CHOICES
      .map(value => [value, words.times[value], words.timeKinds[value]]),
    'row times', clock, store.saveTime),
    custom,
    clockHelp);

  function showOptions() {
    friendOptions.hidden = choice.opponent !== 'friend';
    computerOptions.hidden = choice.opponent !== 'computer';
    custom.hidden = clock.choice !== 'custom';
    clockHelp.hidden = clock.choice === 'none';
  }

  function open(session) {
    context.session = session;
    context.go('game');
  }

  async function start() {
    if (store.loadGame()) {
      const { title, message, yes, no } = words.replace;
      dialog = showDialog({
        title,
        message,
        buttons: [{ label: yes, value: true, primary: true }, { label: no, value: false }],
        dismissValue: false,
      });
      if (!await dialog.result) return;
      store.clearGame();
    }
    const computer = choice.opponent === 'computer';
    const control = controlFor(clock);
    open({
      clock: control ? newClockState(control) : null,
      id: newGameId(),
      game: new Game(),
      autoFlip: !computer && turn.checked,
      flipped: false,
      mode: computer
        ? { type: 'computer', level: choice.level, human: resolveColour(choice.colour) }
        : { type: 'friend' },
    });
  }

  function resume() {
    const saved = store.loadGame();
    if (saved) open(saved);
  }

  showOptions();
  root.append(el('div', { class: 'setup' },
    el('button', { type: 'button', class: 'btn back', onclick: () => context.go('home') }, text.game.buttons.home),
    el('h1', {}, words.title),
    store.loadGame() && el('button', { type: 'button', class: 'btn main wide', onclick: resume }, words.resume),
    el('div', { class: 'panel' },
      tiles('opponent', words.opponent, [
        ['friend', words.friend, words.friendHint],
        ['computer', words.computer, words.computerHint],
      ]),
      friendOptions,
      computerOptions,
      timeOptions,
      el('button', { type: 'button', class: 'btn main wide', onclick: start }, words.start))));

  return () => dialog?.close();
}
