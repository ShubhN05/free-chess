// The same legal moves as the rules engine, found faster for the search.
import { pseudoMoves, applyMove, fileOf, rankOf } from '../engine/index.js';
import { attacked } from './attacked.js';

const kingOf = (board, color) => board.indexOf(color === 'w' ? 'K' : 'k');
const other = color => (color === 'w' ? 'b' : 'w');

// Whether the side to move is in check.
export function kingAttacked(position) {
  const king = kingOf(position.board, position.turn);
  return king >= 0 && attacked(position.board, king, other(position.turn));
}

// On one straight or slanting line, so moving away might open it.
function onALine(a, b) {
  const files = Math.abs(fileOf(a) - fileOf(b));
  const ranks = Math.abs(rankOf(a) - rankOf(b));
  return files === 0 || ranks === 0 || files === ranks;
}

// A test for the moves of this position: does it leave the own king safe?
function legality(position, check) {
  const { board, turn } = position;
  const king = kingOf(board, turn);
  if (king < 0) return () => true;
  const enemy = other(turn);
  return move => {
    // Out of check, a piece that is not on a line with its king cannot expose it.
    if (!check && move.from !== king && move.flag !== 'enpassant' && !onALine(move.from, king)) {
      return true;
    }
    const after = applyMove(position, move).board;
    return !attacked(after, move.from === king ? move.to : king, enemy);
  };
}

export function fastMoves(position, check = kingAttacked(position)) {
  return pseudoMoves(position).filter(legality(position, check));
}

// Only the moves the search follows once the planned depth is reached:
// every reply to a check, otherwise captures and queen promotions.
// `stuck` says that there is no legal move at all.
export function sharpMoves(position, check = kingAttacked(position)) {
  const all = pseudoMoves(position);
  const legal = legality(position, check);
  const moves = (check ? all : all.filter(m => m.captured || m.promotion === 'Q')).filter(legal);
  const stuck = moves.length === 0 && (check || !all.some(legal));
  return { moves, stuck };
}
