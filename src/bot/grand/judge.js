// Judges a position with the neural network. The first layer's sums are kept for
// each move of the line being searched, and brought up to date from an earlier
// one by adding and taking away only what the moves changed.
import {
  QA, QB, SCALE, mirrorFor, feature, bucketOf,
} from './network.js';
import { endgame } from '../master/evaluate.js';

const SLOTS = 128; // more than any line a search follows
const FAR = 6; // further back than this, counting afresh is as quick
const KING = 6;

// The second layer: from the two first-layer sums to a score for the side to move.
export function output({ hidden, outputs, shifts }, mine, from, theirs, other, bucket) {
  let at = bucket * hidden * 2;
  let total = 0;
  for (let i = 0; i < hidden; i++, at++) {
    let n = mine[from + i];
    if (n > 0) {
      if (n > QA) n = QA;
      total += n * n * outputs[at];
    }
  }
  for (let i = 0; i < hidden; i++, at++) {
    let n = theirs[other + i];
    if (n > 0) {
      if (n > QA) n = QA;
      total += n * n * outputs[at];
    }
  }
  return Math.trunc(((total / QA + shifts[bucket]) / (QA * QB)) * SCALE) || 0;
}

export function createJudge(net) {
  const { hidden, weights, biases } = net;
  const sums = [new Int32Array(SLOTS * hidden), new Int32Array(SLOTS * hidden)];
  // Which position each kept sum belongs to.
  const low = [new Int32Array(SLOTS), new Int32Array(SLOTS)];
  const high = [new Int32Array(SLOTS), new Int32Array(SLOTS)];
  const filled = [new Uint8Array(SLOTS), new Uint8Array(SLOTS)];

  // Whether the sum kept for this point of the line is still that position's.
  function kept(position, side, ply) {
    const slot = ply & (SLOTS - 1);
    const now = ply === position.ply;
    return filled[side][slot] === 1
      && low[side][slot] === (now ? position.lo : position.keys[ply * 2])
      && high[side][slot] === (now ? position.hi : position.keys[ply * 2 + 1]);
  }

  function keep(position, side, ply) {
    const slot = ply & (SLOTS - 1);
    const now = ply === position.ply;
    low[side][slot] = now ? position.lo : position.keys[ply * 2];
    high[side][slot] = now ? position.hi : position.keys[ply * 2 + 1];
    filled[side][slot] = 1;
  }

  // Whether the move that led here took this side's king across the middle.
  function turned(position, side, ply) {
    const king = (side << 3) | KING;
    let from = -1;
    let to = -1;
    for (let i = ply * 8, end = i + position.changed[ply]; i < end; i++) {
      const entry = position.changes[i];
      if (entry >> 7 !== king) continue;
      if (entry & 1) to = (entry >> 1) & 63;
      else from = (entry >> 1) & 63;
    }
    return from >= 0 && to >= 0 && mirrorFor(side, from) !== mirrorFor(side, to);
  }

  function count(position, side, mirror) {
    const list = sums[side];
    const base = (position.ply & (SLOTS - 1)) * hidden;
    for (let i = 0; i < hidden; i++) list[base + i] = biases[i];
    const { board } = position;
    for (let square = 0; square < 64; square++) {
      const piece = board[square];
      if (!piece) continue;
      const from = feature(side, piece, square, mirror) * hidden;
      for (let i = 0; i < hidden; i++) list[base + i] += weights[from + i];
    }
    keep(position, side, position.ply);
  }

  // Brings this side's sum up to the present position.
  function update(position, side) {
    const { ply } = position;
    if (kept(position, side, ply)) return;
    const mirror = mirrorFor(side, position.king[side]);
    let start = ply;
    let found = false;
    while (!found && start > 0 && ply - start < FAR && !turned(position, side, start)) {
      start -= 1;
      found = kept(position, side, start);
    }
    if (!found) {
      count(position, side, mirror);
      return;
    }
    const list = sums[side];
    for (let step = start + 1; step <= ply; step++) {
      const base = (step & (SLOTS - 1)) * hidden;
      const before = ((step - 1) & (SLOTS - 1)) * hidden;
      list.copyWithin(base, before, before + hidden);
      for (let i = step * 8, end = i + position.changed[step]; i < end; i++) {
        const entry = position.changes[i];
        const from = feature(side, entry >> 7, (entry >> 1) & 63, mirror) * hidden;
        if (entry & 1) for (let k = 0; k < hidden; k++) list[base + k] += weights[from + k];
        else for (let k = 0; k < hidden; k++) list[base + k] -= weights[from + k];
      }
      keep(position, side, step);
    }
  }

  return {
    // In hundredths of a pawn, for the side to move.
    evaluate(position) {
      update(position, 0);
      update(position, 1);
      const { board, side } = position;
      let pieces = 0;
      for (let square = 0; square < 64; square++) if (board[square]) pieces += 1;
      const base = (position.ply & (SLOTS - 1)) * hidden;
      let score = output(net, sums[side], base, sums[side ^ 1], base, bucketOf(pieces));
      // The network has seen few bare endgames: the written rules help there.
      if (position.pawnLo === 0 || position.phase <= 6) score = endgame(position, score);
      return Math.max(-30000, Math.min(30000, score));
    },
  };
}
