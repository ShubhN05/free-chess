// The Themes page: pick the board your games are shown on.
import { el } from '../../shared/dom.js';
import { pieceElement, applyThemeColours } from '../../board/2d/pieces.js';
import { THEMES, DEFAULTS, loadTheme, worldPath } from '../../../themes/index.js';
import text from '../../../content/themes.js';

// A small corner of the classic board.
async function classicPicture() {
  const [board, style, colours] = await Promise.all(
    ['boards', 'styles', 'colours'].map(kind => loadTheme(kind, DEFAULTS[kind])));
  const pieces = [null, 'k', null, 'n', 'p', null, 'p', null, null, 'P', null, 'P', 'Q', null, 'N', null];
  const picture = el('div', { class: 'preview mini', 'aria-hidden': 'true' },
    pieces.map((piece, i) => el('span', { class: (i + Math.floor(i / 4)) % 2 ? 'shade' : 'plain' },
      piece && pieceElement(piece, style))));
  applyThemeColours(picture, { board, colours });
  return picture;
}

export function themesScreen(root, context) {
  const { store, go } = context;
  let gone = false;
  const list = el('div', { class: 'looks' });
  const button = (label, onclick, extra) =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  root.append(el('div', { class: 'themes-page' },
    el('div', { class: 'themes-top' },
      button(text.home, () => go('home'), ''),
      button(text.play, () => go('play'), 'main')),
    el('h1', {}, text.title),
    el('p', {}, text.intro),
    list,
    el('p', { class: 'small' }, text.failed)));

  async function open() {
    const worlds = await Promise.all(THEMES.worlds.map(id => loadTheme('worlds', id)));
    const classic = await classicPicture();
    if (gone) return;
    const options = [
      { id: 'classic', name: text.classic.name, words: text.classic.text, picture: classic },
      ...worlds.filter(Boolean).map(world => ({
        id: world.id,
        name: world.name,
        words: text.worlds[world.id],
        picture: el('img', {
          class: 'preview', src: worldPath(world, world.preview), alt: '', width: 600, height: 400,
        }),
      })),
    ];
    const saved = store.loadWorld();
    const known = options.some(option => option.id === saved) ? saved : 'classic';
    const cards = options.map(option => {
      const state = el('span', { class: 'state' });
      const card = el('button', {
        type: 'button', class: 'look', onclick: () => { store.saveWorld(option.id); mark(option.id); },
      }, option.picture, el('strong', {}, option.name), el('span', { class: 'about' }, option.words), state);
      return { id: option.id, card, state };
    });
    function mark(id) {
      for (const item of cards) {
        item.card.setAttribute('aria-pressed', String(item.id === id));
        item.state.textContent = item.id === id ? text.chosen : text.choose;
      }
    }
    mark(known);
    list.replaceChildren(...cards.map(item => item.card));
  }

  open();
  return () => { gone = true; };
}
