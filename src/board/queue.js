// Moves are animated one after another. This keeps track of what the squares
// should show meanwhile. No page code here: `play` and `draw` do the showing.
import { planMotion } from './motion.js';

const same = (a, b) => a.length === b.length && a.every((piece, i) => piece === b[i]);

// The squares while a move is playing: pieces in the air are taken off.
function still({ before, plan, dragged }) {
  const board = before.slice();
  for (const { from, to } of plan.moves) {
    board[from] = null;
    board[to] = null;
  }
  if (plan.captured) board[plan.captured.square] = null;
  // A dragged piece has already arrived.
  if (dragged) board[plan.moves[0].to] = plan.moves[0].arrives;
  return board;
}

// `play(job)` returns { done: Promise, cancel() }.
export function createMotionQueue({ play, draw }) {
  let latest = null;
  let shown = Array(64).fill(null);
  let current = null;
  let waiting = [];
  let idle = [];

  const show = board => {
    shown = board;
    draw(shown);
  };

  function rest() {
    const resolve = idle;
    idle = [];
    resolve.forEach(done => done());
  }

  function next() {
    const job = waiting.shift();
    if (!job) {
      rest();
      return;
    }
    show(still(job));
    const land = () => {
      show(job.after);
      next();
    };
    let handle;
    try {
      handle = play(job);
    } catch {
      land();
      return;
    }
    current = handle;
    const ended = () => {
      if (current !== handle) return;
      current = null;
      handle.cancel();
      land();
    };
    handle.done.then(ended, ended);
  }

  function finish() {
    const handle = current;
    current = null;
    waiting = [];
    handle?.cancel();
    if (latest) show(latest);
    rest();
  }

  return {
    finish,
    latest: () => latest,
    busy: () => current !== null || waiting.length > 0,

    push(board, move, { animate = true, dragged = false } = {}) {
      if (latest && same(board, latest)) {
        draw(shown);
        return;
      }
      let plan = animate && latest ? planMotion(latest, board, move) : null;
      if (plan && dragged && plan.moves.length === 1 && !plan.captured) plan = null;
      const before = latest;
      latest = board.slice();
      if (!plan) {
        finish();
        return;
      }
      waiting.push({ before, after: latest, plan, dragged });
      if (!current) next();
    },

    // Resolves when nothing is moving.
    settled() {
      if (!current && !waiting.length) return Promise.resolve();
      return new Promise(resolve => idle.push(resolve));
    },
  };
}
