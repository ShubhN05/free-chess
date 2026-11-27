// What the computer does on its turn: a move, or a draw claim.
import {
  parseFen, applyMove, positionKey, squareName,
} from '../engine/index.js';
import { search } from './search.js';
import { LEVELS, CLAIM_LIMIT } from './levels.js';

const named = ({ from, to }) => ({ from: squareName(from), to: squareName(to) });

// Every position this game has been in, so the search can see repetitions.
function seenKeys(game) {
  let position = parseFen(game.toJSON().start);
  const keys = new Set([positionKey(position)]);
  for (const move of game.history()) {
    position = applyMove(position, move);
    keys.add(positionKey(position));
  }
  return keys;
}

// Returns null if the game is over. Never changes the game.
export function chooseMove(game, level, { random = Math.random, now, overrides = {} } = {}) {
  if (!Object.hasOwn(LEVELS, level)) throw new Error('Unknown level: ' + level);
  if (game.status().over) return null;
  const settings = { ...LEVELS[level], ...overrides };
  const found = search(game.position, { ...settings, seen: seenKeys(game), random, now });

  if (level !== 'hint' && found.score <= CLAIM_LIMIT) {
    const claim = game.claimOptions();
    if (claim.now) return { type: 'claim', move: null };
    if (claim.moves.length) return { type: 'claim', move: named(claim.moves[0]) };
  }

  let { move } = found;
  if (random() < settings.mistakes) {
    const moves = game.legalMoves();
    move = moves[Math.floor(random() * moves.length)];
  }
  const answer = named(move);
  if (move.promotion) answer.promotion = move.promotion;
  return { type: 'move', move: answer };
}
