// What makes two positions "the same" for the repetition rules.
import { toFen } from './fen.js';
import { legalMoves } from './moves.js';

export function positionKey(position) {
  // The en passant square only matters if the capture is really legal.
  const canCapture = position.ep !== null
    && legalMoves(position).some(move => move.flag === 'enpassant');
  const fen = toFen({ ...position, ep: canCapture ? position.ep : null });
  return fen.split(' ').slice(0, 4).join(' ');
}
