// Trying the likely best moves first lets the search skip much more.
import { VALUES } from './evaluate.js';

const sameMove = (a, b) => Boolean(a) && Boolean(b)
  && a.from === b.from && a.to === b.to && a.promotion === b.promotion;

export function createOrdering() {
  const killers = []; // quiet moves that were too good, for each distance from the root
  const history = new Map(); // how often a quiet move was too good anywhere

  const keyOf = move => move.piece + move.to;

  function interest(move, first, ply) {
    if (sameMove(move, first)) return 1e9;
    // Captures: big victim first, then small attacker.
    if (move.captured) {
      return 1e7 + 10 * VALUES[move.captured.toUpperCase()] - VALUES[move.piece.toUpperCase()] / 10;
    }
    if (move.promotion === 'Q') return 9e6;
    const [one, two] = killers[ply] ?? [];
    if (sameMove(move, one)) return 8e6;
    if (sameMove(move, two)) return 7e6;
    return history.get(keyOf(move)) ?? 0;
  }

  return {
    // Sorts the list given, keeping equal moves in the order they came.
    sort(moves, { first = null, ply = 0 } = {}) {
      return moves
        .map(move => [interest(move, first, ply), move])
        .sort((a, b) => b[0] - a[0])
        .map(pair => pair[1]);
    },
    // A move that made the rest of the list unnecessary.
    reward(move, depth, ply) {
      if (move.captured || move.promotion) return;
      const [one] = killers[ply] ?? [];
      if (!sameMove(move, one)) killers[ply] = [move, one];
      history.set(keyOf(move), Math.min(6e6, (history.get(keyOf(move)) ?? 0) + depth * depth));
    },
  };
}
