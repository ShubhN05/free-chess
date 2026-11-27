// Choosing how to play.
import { Game } from '../../engine/index.js';
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { newGameId } from '../../shared/storage.js';
import text from '../../../content/play.js';

export function setupScreen(root, context) {
  const { store } = context;
  const words = text.setup;
  let dialog = null;

  const turn = el('input', { type: 'checkbox' });
  turn.checked = store.loadSettings().autoFlip;
  turn.addEventListener('change', () => store.saveSettings({ autoFlip: turn.checked }));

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
    open({ id: newGameId(), game: new Game(), autoFlip: turn.checked, flipped: false });
  }

  function resume() {
    const saved = store.loadGame();
    if (saved) open(saved);
  }

  root.append(el('div', { class: 'setup' },
    el('button', { type: 'button', class: 'btn back', onclick: () => context.go('home') }, text.game.buttons.home),
    el('h1', {}, words.title),
    store.loadGame() && el('button', { type: 'button', class: 'btn main wide', onclick: resume }, words.resume),
    el('div', { class: 'panel' },
      el('h2', {}, words.opponent),
      el('div', { class: 'choice picked' }, el('b', {}, words.friend), el('span', {}, words.friendHint)),
      el('div', { class: 'choice later' }, el('b', {}, words.computer), el('span', {}, words.soon)),
      el('label', { class: 'check' }, turn, el('span', {}, words.autoFlip)),
      el('button', { type: 'button', class: 'btn main wide', onclick: start }, words.start))));

  return () => dialog?.close();
}
