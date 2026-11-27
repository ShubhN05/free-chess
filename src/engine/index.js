// The only file other folders should import from the engine.
export { Game } from './game.js';
export { START_FEN, parseFen, toFen } from './fen.js';
export { squareIndex, squareName, fileOf, rankOf } from './squares.js';
export { legalMoves, applyMove, inCheck } from './moves.js';
export { isDeadPosition, canPossiblyMate } from './dead.js';
export { positionKey } from './repetition.js';
export { toSan } from './san.js';
// For lessons, whose boards may have no kings.
export { pseudoMoves } from './pseudo.js';
export { isSquareAttacked } from './attacks.js';
