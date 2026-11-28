// The home page. Themes arrive in a later stage.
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

const button = (label, onclick, extra) =>
  el('button', { type: 'button', class: `btn ${extra}`, onclick }, label);

export function homeScreen(root, context) {
  root.append(el('div', { class: 'home' },
    el('header', { class: 'brand' },
      el('span', { class: 'mark', 'aria-hidden': 'true' }, glyph('♞')), text.name),
    el('section', { class: 'hero' },
      el('div', { class: 'hero-words' },
        el('span', { class: 'tag' }, text.tag),
        el('h1', {}, text.titleTop, ' ', el('em', {}, text.titleGold)),
        el('p', {}, text.intro),
        el('div', { class: 'hero-actions' },
          button(text.playNow, () => context.go('play'), 'main'),
          button(text.learnNow, () => context.go('learn'), 'gold'))),
      el('div', { class: 'hero-board' }, el('img', { ...text.board }))),
    el('h2', {}, text.choose),
    el('div', { class: 'cards' }, text.cards.map(item => card(item, context)))));
}
