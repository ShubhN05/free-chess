// Runs the computer player in the background, so the page never freezes.
import { Game } from '../engine/index.js';
import { chooseMove, thinkAhead } from './choose.js';
import { createPonderer } from './ponder.js';

// After its move Master goes on thinking until it is asked something else.
const ahead = createPonderer({ step: (game, timeMs) => thinkAhead(game, 'master', { timeMs }) });

self.onmessage = ({ data: { id, save, level, clock } }) => {
  ahead.stop();
  try {
    const game = Game.fromJSON(save);
    const answer = chooseMove(game, level, { clock });
    self.postMessage({ id, answer });
    if (level === 'master' && answer?.type === 'move' && game.play(answer.move)) ahead.start(game);
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
