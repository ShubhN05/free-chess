// How strong each level is. Change the numbers here.
const hard = { depth: 64, quiet: true, drawAware: true, mistakes: 0, timeMs: 2000 };

export const LEVELS = {
  easy: {
    depth: 1, quiet: false, drawAware: false, mistakes: 0.4, noBlunders: true, timeMs: 1000,
  },
  medium: { depth: 3, quiet: true, drawAware: true, mistakes: 0, timeMs: 3000 },
  hard,
  // Its own, much faster engine (master/), with an opening book.
  master: { engine: 'master', book: true, depth: 64, mistakes: 0, timeMs: 3000 },
  // Master's engine, judging positions with a neural network (grand/).
  grand: {
    engine: 'master', judge: 'network', book: true, depth: 64, mistakes: 0, timeMs: 3000,
  },
  hint: { ...hard, timeMs: 1000 },
};

// The computer claims a draw unless it is ahead by more than this
// (hundredths of a pawn).
export const CLAIM_LIMIT = 150;
