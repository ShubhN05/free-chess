// What the computer does on its turn: a move, or a draw claim.
import {
  parseFen, applyMove, positionKey, squareName,
} from '../engine/index.js';
import { search } from './search.js';
import { evaluate } from './evaluate.js';
import { sensible } from './blunder.js';
import { LEVELS, CLAIM_LIMIT } from './levels.js';
import { createMaster } from './master/search.js';
import { bookMove } from './master/book.js';
import { findMove } from './master/find.js';

const named = ({ from, to }) => ({ from: squareName(from), to: squareName(to) });

function answerOf(move) {
  const answer = named(move);
  if (move.promotion) answer.promotion = move.promotion;
  return { type: 'move', move: answer };
}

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

// Kept between moves: what it has worked out stays useful. Made when first needed.
let master = null;

function think(game, settings, random, now) {
  const options = { ...settings, seen: seenKeys(game), random, now };
  if (settings.engine !== 'master') return search(game.position, options);
  master ??= createMaster();
  return master.search(game.position, options);
}

// Thinks about a position while the other player does, so that what is learned is
// there for the next move. Says whether it is worth going on. Master only.
export function thinkAhead(game, level, { timeMs = 100, random = Math.random, now } = {}) {
  if (!Object.hasOwn(LEVELS, level) || LEVELS[level].engine !== 'master') return false;
  if (game.status().over) return false;
  master ??= createMaster();
  master.search(game.position, {
    timeMs, seen: seenKeys(game), random, now, thinkingAhead: true,
  });
  return true;
}

// How long to think, in thousandths of a second: the level's usual time, but only
// a small share of what is left on the computer's clock.
export function timeFor(usual, clock) {
  if (!clock) return usual;
  const left = Math.max(0, Number(clock.left) || 0);
  const increment = Math.max(0, Number(clock.increment) || 0);
  const share = Math.min(left / 25 + increment * 1.2, left / 4);
  return Math.max(10, Math.min(usual, Math.round(share)));
}

// Returns null if the game is over. Never changes the game.
export function chooseMove(game, level, {
  random = Math.random, now, overrides = {}, clock,
} = {}) {
  if (!Object.hasOwn(LEVELS, level)) throw new Error('Unknown level: ' + level);
  if (game.status().over) return null;
  const settings = { ...LEVELS[level], ...overrides };
  settings.timeMs = timeFor(settings.timeMs, clock);
  if (settings.book) {
    const known = bookMove(game, random);
    if (known) return answerOf(findMove(game.position, known));
  }
  const found = think(game, settings, random, now);

  // Near a draw limit the search sees every quiet line as level, so a computer
  // that is clearly ahead on the board only claims if it also sees trouble.
  const notAhead = found.score <= CLAIM_LIMIT
    && (found.score < 0 || evaluate(game.position) <= CLAIM_LIMIT);
  if (level !== 'hint' && notAhead) {
    const claim = game.claimOptions();
    if (claim.now) return { type: 'claim', move: null };
    if (claim.moves.length) return { type: 'claim', move: named(claim.moves[0]) };
  }

  let { move } = found;
  if (random() < settings.mistakes) {
    const moves = game.legalMoves();
    move = moves[Math.floor(random() * moves.length)];
  }
  if (settings.noBlunders) move = sensible(game.position, move, random);
  return answerOf(move);
}
