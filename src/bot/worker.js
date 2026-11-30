// Runs the computer player in the background, so the page never freezes.
import { chooseMove, thinkAhead, ready } from './choose.js';
import { LEVELS } from './levels.js';
import { createRestorer } from './restore.js';
import { createPonderer, aheadFor } from './ponder.js';

// After its move a computer with Master's engine goes on thinking until it is
// asked something else.
let pondering = 'master';
const ahead = createPonderer({ step: (game, timeMs) => thinkAhead(game, pondering, { timeMs }) });

const restore = createRestorer();

self.onmessage = async ({ data: { id, save, level, clock } }) => {
  ahead.stop();
  try {
    const game = restore(save);
    try {
      await ready(level, game);
    } catch (error) {
      // Not a fault of workers: a download failed, and may work next time.
      self.postMessage({ id, error: String(error), retry: true });
      return;
    }
    const answer = chooseMove(game, level, { clock });
    self.postMessage({ id, answer });
    const mayThink = LEVELS[level]?.engine === 'master' && answer?.type === 'move';
    const plan = mayThink ? aheadFor(clock) : null;
    if (plan && game.play(answer.move)) {
      pondering = level;
      ahead.start(game, plan);
    }
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
