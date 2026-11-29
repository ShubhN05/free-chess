// The saved form of a game, and strict checks for reading it back.
import { squareName } from './squares.js';
import { claimReason } from './claims.js';
import { canPossiblyMate } from './dead.js';

const MOVE_TEXT = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

function fail(reason) {
  throw new Error('Damaged saved game: ' + reason);
}

export function writeSave(start, moves, ending) {
  return {
    version: 1,
    start,
    moves: moves.map(m => squareName(m.from) + squareName(m.to) + (m.promotion ?? '').toLowerCase()),
    ending: ending ? { ...ending } : null,
  };
}

// Checks the shape of saved data and turns its moves into play() requests.
export function readSave(data) {
  if (!data || typeof data !== 'object' || data.version !== 1) fail('unknown version');
  if (typeof data.start !== 'string') fail('no starting position');
  if (!Array.isArray(data.moves)) fail('no move list');
  const moves = data.moves.map(text => {
    if (typeof text !== 'string' || !MOVE_TEXT.test(text)) fail('move ' + text);
    const move = { from: text.slice(0, 2), to: text.slice(2, 4) };
    if (text.length === 5) move.promotion = text[4].toUpperCase();
    return move;
  });
  return { start: data.start, moves, ending: data.ending };
}

// A stored ending must be one that could really have happened in this game.
export function readEnding(ending, game) {
  if (ending === null) return null;
  const { result, reason, withMove } = ending ?? {};
  if (game.status().over) fail('the game had already ended');
  const isDraw = result === 'draw';
  const claim = claimReason(game.repetitions(), game.position.halfmove);
  const isClaim = (reason === 'threefold' || reason === 'fifty') && isDraw && claim === reason;
  // On time a side wins only if it could checkmate; a draw needs one that could not.
  const couldWin = colour => canPossiblyMate(game.position, colour);
  const isTimeout = reason === 'timeout' && (isDraw
    ? !couldWin('w') || !couldWin('b')
    : (result === 'w' || result === 'b') && couldWin(result));
  const valid =
    (reason === 'resignation' && (isDraw || result === 'w' || result === 'b'))
    || isTimeout
    || (reason === 'agreement' && isDraw)
    || isClaim;
  if (!valid) fail('unknown ending');
  if (withMove === undefined) return { result, reason };
  if (withMove !== true || !isClaim || game.history().length === 0) fail('unknown ending');
  return { result, reason, withMove };
}
