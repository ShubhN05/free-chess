// The home page. The 3D board and themes arrive in a later stage.
import { el } from '../../shared/dom.js';
import text from '../../../content/home.js';

// The extra character keeps phones from drawing chess symbols as emoji.
const glyph = symbol => symbol + '︎';

function card({ name, text: description, glyph: symbol, route }, context) {
  const body = [
    el('h3', {}, name),
    el('p', {}, description),
    !route && el('span', { class: 'soon' }, text.soon),
    el('span', { class: 'glyph', 'aria-hidden': 'true' }, glyph(symbol)),
  ];
  return route
    ? el('button', { type: 'button', class: 'card open', onclick: () => context.go(route) }, body)
    : el('div', { class: 'card' }, body);
}

export function homeScreen(root, context) {
  root.append(el('div', { class: 'home' },
    el('header', { class: 'brand' },
      el('span', { class: 'mark', 'aria-hidden': 'true' }, glyph('♞')), text.name),
    el('section', { class: 'hero' },
      el('span', { class: 'tag' }, text.tag),
      el('h1', {}, text.titleTop, ' ', el('em', {}, text.titleGold)),
      el('p', {}, text.intro),
      el('button', { type: 'button', class: 'btn main', onclick: () => context.go('play') }, text.playNow)),
    el('h2', {}, text.choose),
    el('div', { class: 'cards' }, text.cards.map(item => card(item, context)))));
}
