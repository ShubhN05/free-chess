// The board as Learn uses it: square names, stars, arrows and spoken text.
import { squareName, inCheck } from '../../engine/index.js';
import { createBoard } from '../../board/2d/board.js';
import { applyThemeColours } from '../../board/2d/pieces.js';
import { loadTheme, DEFAULTS } from '../../../themes/index.js';
import { fill } from '../../shared/fill.js';
import play from '../../../content/play.js';
import text from '../../../content/learn-ui.js';

const colourOf = piece => (piece === piece.toUpperCase() ? 'w' : 'b');
const pieceName = piece => play.board.pieces[piece.toUpperCase()];

// "e4, white pawn, star", for screen readers.
function describe(square, piece, state) {
  const what = piece
    ? `${play.colour[colourOf(piece)].toLowerCase()} ${pieceName(piece)}`
    : text.lesson.boardEmpty;
  const extras = ['starred', 'marked', 'hinted']
    .map(name => state[name] && text.lesson[name]);
  return [square, what, ...extras].filter(Boolean).join(', ');
}

// What just happened, in words.
export function spokenMove({ position, lastMove }) {
  if (!lastMove) return '';
  const piece = position.board[lastMove.to];
  if (!piece) return '';
  const name = pieceName(piece);
  return fill(text.lesson.moved, {
    piece: name[0].toUpperCase() + name.slice(1),
    from: squareName(lastMove.from),
    to: squareName(lastMove.to),
  });
}

export async function loadLessonTheme() {
  const [board, style, colours] = await Promise.all(
    ['boards', 'styles', 'colours'].map(kind => loadTheme(kind, DEFAULTS[kind])));
  return { board, style, colours };
}

// `handlers` get square names. Returns { draw(view, orientation), destroy() }.
export function createLessonBoard(slot, theme, handlers = {}) {
  const board = createBoard(slot, {
    onTap: square => handlers.tap?.(squareName(square)),
    onDragStart: square => handlers.select?.(squareName(square)),
    onDrop: (from, to) => handlers.drop?.(squareName(from), to === null ? null : squareName(to)),
    canDrag: square => handlers.movable?.(squareName(square)) ?? false,
    describe,
  });
  board.setTheme(theme);
  applyThemeColours(slot, theme);

  return {
    draw({
      position, orientation = 'w', selected = null, targets = [], lastMove = null,
      hint = null, stars = [], marks = [], arrows = [],
    }) {
      const king = position.turn === 'w' ? 'K' : 'k';
      const check = inCheck(position) ? position.board.indexOf(king) : null;
      board.setOrientation(orientation);
      board.setPosition(position.board);
      board.setHighlights({ selected, targets, lastMove, check, hint });
      board.setMarks({ stars, marks, arrows });
    },
    destroy: () => board.destroy(),
  };
}
