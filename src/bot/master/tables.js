// The learned numbers, laid out the way the board and the judging read them.
import { F, SIZE } from './features.js';
import { MG, EG } from './weights.js';

// How much each piece keeps the game a middlegame. All pieces on: 24.
export const PHASE = Int8Array.from([0, 0, 1, 1, 2, 4, 0, 0, 0, 0, 1, 1, 2, 4, 0, 0]);

// What a piece is worth on a square, by piece number and square; black pieces
// count against White.
function build(values) {
  const table = new Int16Array(16 * 64);
  for (let type = 1; type <= 6; type++) {
    for (let square = 0; square < 64; square++) {
      const place = F.squares + (type - 1) * 64;
      table[type * 64 + square] = values[place + square];
      table[(type | 8) * 64 + square] = -values[place + (square ^ 56)];
    }
  }
  return table;
}

export const PIECE_MG = build(MG);
export const PIECE_EG = build(EG);

// Both numbers of a term in one: the endgame one in the upper half.
export const PACKED = Int32Array.from({ length: SIZE }, (_, i) => (EG[i] << 16) + MG[i]);
