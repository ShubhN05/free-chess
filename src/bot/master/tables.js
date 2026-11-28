// What each piece is worth on each square, in the middle game and in the
// endgame. In hundredths of a pawn. These numbers are our own.

export const VALUE_MG = [0, 90, 330, 345, 480, 960, 0];
export const VALUE_EG = [0, 120, 300, 325, 540, 980, 0];
// How much each piece keeps the game a middlegame. All pieces on: 24.
export const PHASE = Int8Array.from([0, 0, 1, 1, 2, 4, 0, 0, 0, 0, 1, 1, 2, 4, 0, 0]);

// 0 on the edge files or ranks, 3 in the two middle ones.
const inward = i => Math.min(i, 7 - i);

// Each function sees the board from its own side: rank 0 is home.
const SQUARES = [
  null,
  { // pawn
    mg(file, rank) {
      const centre = file === 3 || file === 4 ? [0, -6, 12, 28, 34, 40, 50, 0][rank] : 0;
      const side = file === 2 || file === 5 ? [0, 0, 4, 10, 16, 24, 40, 0][rank] : 0;
      const edge = file < 2 || file > 5 ? [0, 2, 0, 2, 8, 18, 36, 0][rank] : 0;
      return centre + side + edge;
    },
    eg: (file, rank) => [0, 0, 4, 10, 22, 42, 70, 0][rank] + (file === 0 || file === 7 ? 4 : 0),
  },
  { // knight
    mg: (file, rank) => (inward(file) + inward(rank)) * 12 - 34 + (rank >= 3 && rank <= 5 ? 8 : 0)
      - (rank === 0 ? 14 : 0) - (rank === 7 ? 10 : 0),
    eg: (file, rank) => (inward(file) + inward(rank)) * 11 - 33,
  },
  { // bishop
    mg: (file, rank) => (inward(file) + inward(rank)) * 5 - 12 - (rank === 0 ? 14 : 0)
      + (file === rank || file === 7 - rank ? 8 : 0) + (rank === 1 && (file === 1 || file === 6) ? 12 : 0),
    eg: (file, rank) => (inward(file) + inward(rank)) * 6 - 16,
  },
  { // rook
    mg: (file, rank) => (rank === 6 ? 24 : 0) + inward(file) * 5 - 8 - (rank === 0 && file === 0 ? 4 : 0),
    eg: (file, rank) => (rank === 6 ? 12 : 0) + (rank >= 4 ? 4 : 0),
  },
  { // queen
    mg: (file, rank) => (inward(file) + inward(rank)) * 3 - 6 - (rank > 2 ? 4 : 0),
    eg: (file, rank) => (inward(file) + inward(rank)) * 7 - 20,
  },
  { // king
    mg: (file, rank) => [24, 34, 12, -10, -4, 6, 36, 26][file] * (rank === 0 ? 1 : 0)
      - [0, 14, 42, 62, 78, 90, 100, 110][rank] + (rank === 1 && (file < 3 || file > 4) ? 8 : 0),
    eg: (file, rank) => (inward(file) + inward(rank)) * 14 - 42,
  },
];

// Indexed by piece number and square; black pieces count against White.
function build(values, stage) {
  const table = new Int16Array(16 * 64);
  for (let type = 1; type <= 6; type++) {
    for (let square = 0; square < 64; square++) {
      const [file, rank] = [square & 7, square >> 3];
      table[type * 64 + square] = values[type] + SQUARES[type][stage](file, rank);
      table[(type | 8) * 64 + square] = -(values[type] + SQUARES[type][stage](file, 7 - rank));
    }
  }
  return table;
}

export const PIECE_MG = build(VALUE_MG, 'mg');
export const PIECE_EG = build(VALUE_EG, 'eg');
