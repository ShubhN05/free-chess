import assert from 'node:assert/strict';
import { squareIndex } from '../src/engine/squares.js';
import { parseFen } from '../src/engine/fen.js';
import { legalMoves, applyMove } from '../src/engine/moves.js';

// Find the legal move 'e2e4' in a position and apply it.
export function play(fen, text) {
  const position = parseFen(fen);
  const to = squareIndex(text.slice(2, 4));
  const move = legalMoves(position, squareIndex(text.slice(0, 2))).find(m => m.to === to);
  assert.ok(move, `${text} should be legal`);
  return applyMove(position, move);
}

// Repeatable random numbers between 0 and 1.
export function seeded(seed) {
  let state = seed + 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Play a space-separated list of moves on a Game and check each is accepted.
export function run(game, moves) {
  for (const text of moves.split(' ')) {
    const move = game.play({ from: text.slice(0, 2), to: text.slice(2, 4) });
    assert.ok(move, `${text} should be accepted`);
  }
}
