// Choosing how to play.
import { Game } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { newGameId } from '../../shared/storage.js';
import { resolveColour } from './setup-model.js';
import text from '../../../content/play.js';

export function setupScreen(root, context) {
  const { store } = context;
  const words = text.setup;
  const choice = store.loadChoice();
  let dialog = null;

  // A set of radio buttons drawn as large tiles. `options` is [value, label, hint].
  function tiles(name, label, options, extra = '') {
    return el('fieldset', { class: `tiles ${extra}`.trim() },
      el('legend', {}, label),
      options.map(([value, title, description]) => {
        const input = el('input', { type: 'radio', name, value });
        input.checked = choice[name] === value;
        input.addEventListener('change', () => {
          choice[name] = value;
          store.saveChoice(choice);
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
      .map(([value, title]) => [value, title, words.levelHints[value]]), 'row four'),
    tiles('colour', words.yourColour, Object.entries(words.colours), 'row'));

  function showOptions() {
    friendOptions.hidden = choice.opponent !== 'friend';
    computerOptions.hidden = choice.opponent !== 'computer';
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
    open({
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
      el('button', { type: 'button', class: 'btn main wide', onclick: start }, words.start))));

  return () => dialog?.close();
}
