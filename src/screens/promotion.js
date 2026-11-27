// The "which piece?" question, shared by games and lessons.
import { pieceElement } from '../board/2d/pieces.js';
import { el } from '../shared/dom.js';
import text from '../../content/play.js';

// Options for showDialog; the answer is 'Q', 'R', 'B', 'N' or null.
export function promotionQuestion(color, theme) {
  const { promotion } = text.ask;
  const { pieces } = text.board;
  const choices = ['Q', 'R', 'B', 'N'].map(type => {
    const piece = color === 'w' ? type : type.toLowerCase();
    return {
      label: el('span', { class: 'choice-piece' },
        pieceElement(piece, theme.style), el('small', {}, pieces[type])),
      value: type,
      name: pieces[type],
    };
  });
  return {
    title: promotion.title,
    message: promotion.message,
    buttons: [...choices, { label: promotion.cancel, value: null }],
    dismissValue: null,
    dismissOnOutside: true,
  };
}
