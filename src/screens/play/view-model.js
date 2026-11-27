// Turning game data into the things the page shows. No screen code here.
import {
  parseFen, applyMove, toSan, squareName,
} from '../../engine/index.js';
import text from '../../../content/play.js';

const STRONGEST_FIRST = 'QRBNP';

export const fill = (template, values) =>
  template.replace(/\{(\w+)\}/g, (_, name) => values[name]);

// The pieces each side has taken.
export function capturedPieces(history) {
  const taken = { w: [], b: [] };
  for (const { piece, captured } of history) {
    if (captured) taken[piece === piece.toUpperCase() ? 'w' : 'b'].push(captured);
  }
  const strength = p => STRONGEST_FIRST.indexOf(p.toUpperCase());
  for (const list of Object.values(taken)) list.sort((a, b) => strength(a) - strength(b));
  return taken;
}

// The move list, one row for each move number.
export function moveRows(startFen, history) {
  const rows = [];
  let position = parseFen(startFen);
  for (const move of history) {
    const name = toSan(position, move);
    if (position.turn === 'w') rows.push({ number: position.fullmove, white: name, black: '' });
    else if (rows.at(-1)?.number === position.fullmove) rows.at(-1).black = name;
    else rows.push({ number: position.fullmove, white: '…', black: name });
    position = applyMove(position, move);
  }
  return rows;
}

export function resultText(status, turn, mode) {
  const message = statusText(status, turn);
  if (mode.type !== 'computer' || !status.over || status.result === 'draw') return message;
  if (status.reason === 'resignation' && status.result !== mode.human) return text.game.resigned;
  return (status.result === mode.human ? text.game.youWin : text.game.computerWins) + message;
}

export function statusText({ over, result, reason, check }, turn) {
  const { status, colour } = text;
  if (!over) return fill(status.turn, { colour: colour[turn] }) + (check ? status.check : '');
  if (result === 'draw') return status.draws[reason];
  const loser = colour[result === 'w' ? 'b' : 'w'];
  return fill(status.wins[reason], { colour: colour[result], loser });
}

// The suggested move in words, for everyone including screen reader users.
export function hintText(hint, board) {
  if (!hint) return '';
  const piece = text.board.pieces[board[hint.from].toUpperCase()];
  return fill(text.game.hintWords, { piece, from: squareName(hint.from), to: squareName(hint.to) });
}
