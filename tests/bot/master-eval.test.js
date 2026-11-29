// Master's judging: a sum of named terms, each with a number learned from games.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, applyMove, legalMoves, toFen,
} from '../../src/engine/index.js';
import { evaluate } from '../../src/bot/master/evaluate.js';
import { fromEngine } from '../../src/bot/master/position.js';
import { SIZE, F, GROUPS } from '../../src/bot/master/features.js';
import { MG, EG } from '../../src/bot/master/weights.js';
import { seeded } from '../helpers.js';

// The same position with the colours swapped and the board turned.
function mirrored(fen) {
  const [rows, turn, castling, ep, ...rest] = fen.split(' ');
  const swap = text => text.replace(/[a-z]/gi, c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));
  const rights = castling === '-' ? '-' : [...'KQkq'].filter(c => swap(castling).includes(c)).join('');
  return [swap(rows.split('/').reverse().join('/')), turn === 'w' ? 'b' : 'w', rights,
    ep === '-' ? '-' : ep[0] + (9 - Number(ep[1])), ...rest].join(' ');
}

// Positions met by playing random moves, so every kind of term turns up.
function randomPositions(count) {
  const random = seeded(21);
  const starts = [START_FEN, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', '4k3/pppp4/8/8/8/8/4PPPP/4K3 w - - 0 1',
    '2r3k1/pP3ppp/8/3P4/3p4/8/Pp3PPP/2R3K1 w - - 0 1'];
  const found = [];
  for (let game = 0; found.length < count; game += 1) {
    let position = parseFen(starts[game % starts.length]);
    for (let ply = 0; ply < 90 && found.length < count; ply += 1) {
      const moves = legalMoves(position);
      if (!moves.length) break;
      // Captures less often than they come up, so that boards stay full longer.
      let move = moves[Math.floor(random() * moves.length)];
      if (move.captured && random() < 0.5) move = moves[Math.floor(random() * moves.length)];
      position = applyMove(position, move);
      found.push(position);
    }
  }
  return found;
}

const POSITIONS = randomPositions(1500);

test('the groups fill the list of numbers exactly', () => {
  assert.equal(MG.length, SIZE);
  assert.equal(EG.length, SIZE);
  let at = 0;
  for (const [name, length] of Object.entries(GROUPS)) {
    assert.equal(F[name], at, name);
    at += length;
  }
  assert.equal(at, SIZE);
  for (const list of [MG, EG]) {
    assert.ok(list.every(n => Number.isInteger(n) && Math.abs(n) < 4000));
  }
});

test('both colours are judged the same way in any position', () => {
  for (const position of POSITIONS) {
    const fen = toFen(position);
    assert.equal(evaluate(fromEngine(position)), evaluate(fromEngine(parseFen(mirrored(fen)))), fen);
  }
});

test('the traced terms add up to the score', () => {
  let compared = 0;
  const used = new Set();
  for (const position of POSITIONS) {
    const board = fromEngine(position);
    const trace = new Int16Array(SIZE);
    const found = {};
    const score = evaluate(board, trace, found);
    if (found.scaled) continue; // an endgame rule changed it
    let mg = 0;
    let eg = 0;
    for (let i = 0; i < SIZE; i += 1) {
      if (trace[i]) used.add(i);
      mg += trace[i] * MG[i];
      eg += trace[i] * EG[i];
    }
    const phase = Math.min(24, board.phase);
    const white = (mg * phase + eg * (24 - phase)) / 24;
    const expected = Math.trunc(position.turn === 'w' ? white : -white) || 0;
    assert.equal(score, expected, toFen(position));
    assert.equal(evaluate(board), score, 'tracing changes nothing');
    compared += 1;
  }
  assert.ok(compared > 1000, `${compared}`);
  // Nearly every kind of term turns up somewhere.
  const silent = Object.keys(GROUPS).filter((name) => {
    for (let i = F[name]; i < F[name] + GROUPS[name]; i += 1) if (used.has(i)) return false;
    return true;
  });
  assert.deepEqual(silent, []);
});

test('judging is quick', () => {
  const boards = POSITIONS.slice(0, 200).map(p => fromEngine(p));
  const started = performance.now();
  let sum = 0;
  for (let i = 0; i < 100000; i += 1) sum += evaluate(boards[i % boards.length]);
  const each = (performance.now() - started) / 100; // microseconds
  assert.ok(Number.isFinite(sum) && each < 25, `${each.toFixed(1)} microseconds`);
});
