// The worker keeps its game between questions and plays only what is new:
// replaying a long game each time would come off the computer's clock.
import { Game } from '../engine/index.js';

const request = text => ({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4]?.toUpperCase() });

// Brings the kept game to the saved one, or says it cannot.
function carryOn(game, save) {
  const kept = game.toJSON();
  if (save?.version !== kept.version || save.start !== kept.start || save.ending !== null
    || kept.ending !== null || !Array.isArray(save.moves)) return false;
  let same = 0;
  while (same < kept.moves.length && kept.moves[same] === save.moves[same]) same += 1;
  for (let i = kept.moves.length; i > same; i -= 1) game.undo();
  return save.moves.slice(same).every(
    text => typeof text === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text) && game.play(request(text)),
  );
}

// Returns a function that gives the game for a save. Throws if it is damaged.
export function createRestorer() {
  let game = null;
  return (save) => {
    if (game && carryOn(game, save)) return game;
    game = null;
    game = Game.fromJSON(save);
    return game;
  };
}
