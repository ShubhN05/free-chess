// Standard move names, such as Nf3, exd5, O-O and Rh8#.
import { squareName } from './squares.js';
import { legalMoves, applyMove, inCheck } from './moves.js';

// The least detail that tells this piece apart from others that can go there.
function origin(position, move) {
  const rivals = legalMoves(position).filter(other =>
    other.piece === move.piece && other.to === move.to && other.from !== move.from);
  if (rivals.length === 0) return '';
  const [file, rank] = squareName(move.from);
  if (rivals.every(other => squareName(other.from)[0] !== file)) return file;
  if (rivals.every(other => squareName(other.from)[1] !== rank)) return rank;
  return file + rank;
}

function body(position, move) {
  if (move.flag === 'castle-k') return 'O-O';
  if (move.flag === 'castle-q') return 'O-O-O';
  const type = move.piece.toUpperCase();
  const target = squareName(move.to);
  if (type === 'P') {
    const taken = move.captured ? squareName(move.from)[0] + 'x' : '';
    return taken + target + (move.promotion ? '=' + move.promotion : '');
  }
  return type + origin(position, move) + (move.captured ? 'x' : '') + target;
}

// `position` is the position before the move.
export function toSan(position, move) {
  const after = applyMove(position, move);
  const mark = !inCheck(after) ? '' : legalMoves(after).length ? '+' : '#';
  return body(position, move) + mark;
}
