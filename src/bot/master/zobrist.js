// Fixed "random" numbers that give every position its own pair of numbers.
let state = 0x1f123bb5;
function next() {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return state | 0;
}
const numbers = count => Int32Array.from({ length: count * 2 }, next);

export const Z_PIECE = numbers(16 * 64); // piece number and square
export const Z_SIDE = numbers(1);
export const Z_CASTLE = numbers(16); // each set of castling rights
export const Z_EP = numbers(8); // the file of an en passant square
