// One "watch" step: the position, then its move after a short pause.
import { parseFen, applyMove, squareIndex } from '../engine/index.js';
import { findMove } from './moves.js';
import { createDelay } from './delay.js';

const MOVE_MS = 700;

// The position once a step's move (if any) has been played.
export function finalPosition({ fen, move }) {
  const position = parseFen(fen);
  return move ? applyMove(position, findMove(position, move)) : position;
}

// `onSettled` runs once everything the step has to show is on the board.
export function createWatch(step, { schedule, onChange, onSettled }) {
  const delay = createDelay(schedule);
  let position = parseFen(step.fen);
  let lastMove = null;

  return {
    // Call once the step is on screen.
    start() {
      if (!step.move) return onSettled();
      delay.later(MOVE_MS, () => {
        const move = findMove(position, step.move);
        position = finalPosition(step);
        lastMove = { from: move.from, to: move.to };
        onChange();
        onSettled();
      });
    },
    view: () => ({
      position,
      lastMove,
      marks: (step.marks ?? []).map(squareIndex),
      arrows: (step.arrows ?? []).map(pair => pair.map(squareIndex)),
    }),
    destroy: () => delay.stop(),
  };
}
