// One "watch" step: the position, then its moves, one after another.
import { parseFen, applyMove, squareIndex } from '../engine/index.js';
import { findMove } from './moves.js';
import { createDelay } from './delay.js';

const MOVE_MS = 700;

// A step has one `move`, a `line` of several, or none.
const movesOf = step => step.line ?? (step.move ? [step.move] : []);

// The position once a step's moves have been played.
export function finalPosition(step) {
  return movesOf(step).reduce(
    (position, uci) => applyMove(position, findMove(position, uci)), parseFen(step.fen));
}

// `onSettled` runs once everything the step has to show is on the board.
export function createWatch(step, { schedule, onChange, onSettled }) {
  const delay = createDelay(schedule);
  const moves = movesOf(step);
  let position = parseFen(step.fen);
  let lastMove = null;

  function playFrom(index) {
    if (index >= moves.length) {
      onSettled();
      return;
    }
    delay.later(MOVE_MS, () => {
      const move = findMove(position, moves[index]);
      position = applyMove(position, move);
      lastMove = { from: move.from, to: move.to };
      onChange();
      playFrom(index + 1);
    });
  }

  return {
    // Call once the step is on screen.
    start: () => playFrom(0),
    view: () => ({
      position,
      lastMove,
      marks: (step.marks ?? []).map(squareIndex),
      arrows: (step.arrows ?? []).map(pair => pair.map(squareIndex)),
    }),
    destroy: () => delay.stop(),
  };
}
