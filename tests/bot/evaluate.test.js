import test from 'node:test';
import assert from 'node:assert/strict';
import { START_FEN, parseFen, legalMoves, applyMove } from '../../src/engine/index.js';
import { evaluate, VALUES } from '../../src/bot/evaluate.js';
import { seeded } from '../helpers.js';

// All scores below are for White to move.
const score = fen => evaluate(parseFen(fen));
const better = (a, b, by = 0) => assert.ok(score(a) > score(b) + by, `${a} ${score(a)} <= ${b} ${score(b)} + ${by}`);

// The same position with colours swapped and the board turned.
const mirror = ({ board, turn, ...rest }) => ({
  ...rest,
  turn: turn === 'w' ? 'b' : 'w',
  board: board.map((_, i) => {
    const piece = board[i ^ 56];
    if (!piece) return null;
    return piece === piece.toUpperCase() ? piece.toLowerCase() : piece.toUpperCase();
  }),
});

test('colours are judged alike in thousands of positions', () => {
  for (let game = 0; game < 40; game++) {
    const random = seeded(game);
    let position = parseFen(START_FEN);
    for (let ply = 0; ply < 150; ply++) {
      assert.equal(evaluate(mirror(position)), evaluate(position), `game ${game} ply ${ply}`);
      const moves = legalMoves(position);
      if (!moves.length) break;
      const captures = moves.filter(m => m.captured);
      const from = captures.length && random() < 0.5 ? captures : moves;
      position = applyMove(position, from[Math.floor(random() * from.length)]);
    }
  }
});

test('a passed pawn is an asset', () => {
  better('4k3/p7/8/3P4/8/8/8/4K3 w - -', '4k3/3p4/8/3P4/8/8/8/4K3 w - -', 20);
});

test('doubled and lonely pawns are weaknesses', () => {
  better('4k3/pp6/8/8/8/8/PP6/4K3 w - -', '4k3/pp6/8/8/8/P7/P7/4K3 w - -', 10);
  better('4k3/pp6/8/8/8/8/PP6/4K3 w - -', '4k3/pp6/8/8/8/8/P1P5/4K3 w - -', 10);
});

test('two bishops work well together', () => {
  better('4k3/pppp4/8/8/8/8/PPPP4/2B1KB2 w - -', '4k3/pppp4/8/8/8/8/PPPP4/2B1KN2 w - -',
    VALUES.B - VALUES.N + 15);
});

test('a rook likes an open file', () => {
  better('r3k3/pppp4/8/8/8/8/PPP5/3RK3 w - -', 'r3k3/pppp4/8/8/8/8/PPP5/2R1K3 w - -', 5);
});

test('with queens on, a king behind its pawns is safer', () => {
  better('r2q1rk1/5ppp/8/8/8/8/5PPP/R2Q1RK1 w - -', 'r2q1rk1/5ppp/8/8/5PPP/8/8/R2Q1RK1 w - -', 20);
});

test('a pawn the enemy king cannot catch is worth much more', () => {
  better('8/8/8/1P6/8/8/6k1/K7 w - -', '8/4k3/8/1P6/8/8/8/K7 w - -', 200);
});

test('a lone king is driven to the edge', () => {
  better('k7/8/2K5/8/8/8/8/6Q1 w - -', '8/8/8/3k4/8/2K5/8/6Q1 w - -', 40);
});

test('with bishop and knight the corner of the bishop colour is the goal', () => {
  // The bishop on d2 is dark: h8 is right, a8 is wrong.
  better('7k/8/5K2/8/4N3/8/3B4/8 w - -', 'k7/8/2K5/8/3N4/8/3B4/8 w - -', 40);
});

test('two knights alone cannot force mate', () => {
  assert.ok(Math.abs(score('4k3/8/8/8/8/8/8/1N2K1N1 w - -')) < 150);
});
