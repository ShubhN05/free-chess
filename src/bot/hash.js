// A number for a position (Zobrist hashing), to recognise it again quickly.
import { parseFen } from '../engine/index.js';

const PIECES = 'PNBRQKpnbrqk';

// Fixed "random" numbers, the same on every run.
let state = 0x2545f491;
function next() {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return state | 0;
}
const numbers = count => Array.from({ length: count }, () => [next(), next()]);

const ON_SQUARE = numbers(PIECES.length * 64);
const BLACK_TO_MOVE = numbers(1)[0];
const CASTLING = Object.fromEntries([...'KQkq'].map(letter => [letter, numbers(1)[0]]));
const EN_PASSANT = numbers(8);
const INDEX = Object.fromEntries([...PIECES].map((piece, i) => [piece, i * 64]));

// The en passant square only counts if a pawn stands ready to use it.
function canUse({ board, turn, ep }) {
  const rank = turn === 'w' ? ep - 8 : ep + 8;
  const pawn = turn === 'w' ? 'P' : 'p';
  return [-1, 1].some(side => (ep % 8) + side >= 0 && (ep % 8) + side < 8 && board[rank + side] === pawn);
}

export function hashOf(position) {
  const { board, turn, castling, ep } = position;
  let high = 0;
  let low = 0;
  const mix = ([a, b]) => {
    high ^= a;
    low ^= b;
  };
  for (let square = 0; square < 64; square++) {
    const piece = board[square];
    if (piece) mix(ON_SQUARE[INDEX[piece] + square]);
  }
  if (turn === 'b') mix(BLACK_TO_MOVE);
  for (const letter of castling) mix(CASTLING[letter]);
  if (ep !== null && canUse(position)) mix(EN_PASSANT[ep % 8]);
  // 53 bits, the most a JavaScript number holds exactly.
  return (high >>> 11) * 4294967296 + (low >>> 0);
}

// The number of a position written as the rules engine's repetition key.
export const hashOfKey = key => hashOf(parseFen(key));
