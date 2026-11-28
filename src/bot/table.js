// Remembers positions already searched, so they need not be searched twice.
import { isMateScore } from './score.js';

export const EXACT = 'exact'; // the score
export const LOWER = 'lower'; // at least the score
export const UPPER = 'upper'; // at most the score

// Mate scores are stored as a distance from the position itself.
const shifted = (score, by) => (isMateScore(score) ? score + Math.sign(score) * by : score);

export function createTable({ limit = 200000 } = {}) { // small enough for a phone
  const entries = new Map();
  return {
    size: () => entries.size,
    read(key, ply) {
      const entry = entries.get(key);
      if (!entry) return null;
      return { ...entry, score: shifted(entry.score, -ply) };
    },
    write(key, { depth, score, bound, move, ply }) {
      const old = entries.get(key);
      // A deeper result is worth more than a shallower guess.
      if (old && old.depth > depth && bound !== EXACT) return;
      if (!old && entries.size >= limit) entries.clear();
      entries.set(key, { depth, score: shifted(score, ply), bound, move });
    },
  };
}
