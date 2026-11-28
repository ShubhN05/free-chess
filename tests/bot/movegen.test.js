import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, legalMoves, applyMove, inCheck,
} from '../../src/engine/index.js';
import { fastMoves, sharpMoves, kingAttacked } from '../../src/bot/movegen.js';
import { seeded } from '../helpers.js';

const text = m => `${m.from}-${m.to}-${m.promotion ?? ''}-${m.flag}`;

function same(position, label) {
  const legal = legalMoves(position);
  assert.deepEqual(fastMoves(position).map(text).sort(), legal.map(text).sort(), label);
  const { moves, stuck } = sharpMoves(position);
  const sharp = inCheck(position) ? legal : legal.filter(m => m.captured || m.promotion === 'Q');
  assert.deepEqual(moves.map(text).sort(), sharp.map(text).sort(), label);
  assert.equal(stuck, legal.length === 0, label);
}

const TRICKY = [
  START_FEN,
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
  'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
  'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
  '8/8/8/8/k2Pp2Q/8/8/4K3 b - d3 0 1', // en passant would uncover the king
  '4k3/8/8/8/8/8/8/4K3 w - - 0 1',
  '8/8/8/8/8/8/8/R7 w - - 0 1', // no kings at all
];

test('the fast moves match the rules engine in tricky positions', () => {
  for (const fen of TRICKY) {
    const position = parseFen(fen);
    same(position, fen);
    for (const move of legalMoves(position)) same(applyMove(position, move), `${fen} ${text(move)}`);
  }
});

test('and in thousands of positions from random games', () => {
  for (let game = 0; game < 40; game++) {
    const random = seeded(game);
    let position = parseFen(TRICKY[game % 5]);
    for (let ply = 0; ply < 80; ply++) {
      same(position, `game ${game} ply ${ply}`);
      assert.equal(kingAttacked(position), inCheck(position));
      const moves = legalMoves(position);
      if (!moves.length) break;
      position = applyMove(position, moves[Math.floor(random() * moves.length)]);
    }
  }
});
