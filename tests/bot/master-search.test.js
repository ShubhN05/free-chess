import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Game, parseFen, applyMove, legalMoves, inCheck, squareName, positionKey,
} from '../../src/engine/index.js';
import { createMaster } from '../../src/bot/master/search.js';
import { see } from '../../src/bot/master/see.js';
import { evaluate } from '../../src/bot/master/evaluate.js';
import { fromEngine, toUci } from '../../src/bot/master/position.js';
import { MATE } from '../../src/bot/score.js';
import { seeded } from '../helpers.js';

const uci = move => squareName(move.from) + squareName(move.to) + (move.promotion?.toLowerCase() ?? '');
const think = (fen, options = {}) => createMaster().search(parseFen(fen), {
  timeMs: 400, random: seeded(3), ...options,
});

// The same position with the colours swapped and the board turned.
function mirrored(fen) {
  const [rows, turn, castling, ep, ...rest] = fen.split(' ');
  const swap = text => text.replace(/[a-z]/gi, c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));
  const rights = castling === '-' ? '-' : [...'KQkq'].filter(c => swap(castling).includes(c)).join('');
  return [swap(rows.split('/').reverse().join('/')), turn === 'w' ? 'b' : 'w', rights,
    ep === '-' ? '-' : ep[0] + (9 - Number(ep[1])), ...rest].join(' ');
}

const SAMPLES = [
  'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5',
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
  '2r3k1/pp3ppp/4p3/3p4/3P4/2P1PN2/PP3PPP/R5K1 b - - 0 1',
  '7k/8/8/8/8/1B6/3N4/4K3 w - - 0 1',
];

test('both colours are judged the same way', () => {
  for (const fen of SAMPLES) {
    assert.equal(evaluate(fromEngine(parseFen(fen))), evaluate(fromEngine(parseFen(mirrored(fen)))), fen);
  }
});

test('material counts: a queen up is clearly winning, and a level start is level', () => {
  const score = fen => evaluate(fromEngine(parseFen(fen)));
  assert.ok(score('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') > 600);
  assert.ok(Math.abs(score('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')) < 40);
  // Two knights alone can force nothing.
  assert.ok(Math.abs(score('7k/8/8/8/8/8/2NN4/4K3 w - - 0 1')) < 120);
});

test('captures are weighed: what the exchange wins or loses', () => {
  const worth = (fen, move) => {
    const position = fromEngine(parseFen(fen));
    const found = position.legal().find(m => toUci(m) === move);
    return see(position, found);
  };
  // A free pawn; a pawn guarded by a pawn taken by a queen; a long exchange.
  assert.ok(worth('4k3/8/8/3p4/8/8/8/3QK3 w - - 0 1', 'd1d5') > 0);
  assert.ok(worth('4k3/8/2p5/3p4/8/8/8/3QK3 w - - 0 1', 'd1d5') < -500);
  assert.ok(worth('3rk3/8/8/3p4/8/8/3R4/3RK3 w - - 0 1', 'd2d5') > 0);
  assert.ok(worth('3rk3/3r4/8/3p4/8/8/8/3RK3 w - - 0 1', 'd1d5') < -300);
  const position = fromEngine(parseFen('3rk3/8/8/3p4/8/8/3R4/3RK3 w - - 0 1'));
  const before = [...position.board].join();
  see(position, position.legal().find(m => toUci(m) === 'd2d5'));
  assert.equal([...position.board].join(), before, 'the board is left as it was');
});

test('finds mate in one, two and three, and knows how far it is', () => {
  const cases = [
    ['k7/8/1K6/8/8/8/8/7R w - - 0 1', 'h1h8', 1],
    ['kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1', 'a1a6', 3],
    ['rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 1', 'd3d8', 5],
  ];
  for (const [fen, move, plies] of cases) {
    const found = think(fen, { timeMs: 1500 });
    assert.equal(uci(found.move), move, fen);
    assert.equal(found.score, MATE - plies, fen);
  }
});

test('takes what is free, and does not give its queen away', () => {
  assert.equal(uci(think('6k1/5pp1/7p/3n4/8/8/5PPP/3R2K1 w - - 0 1').move), 'd1d5');
  const guarded = think('6k1/5ppp/2p5/3n4/8/8/5PPP/3Q2K1 w - - 0 1').move;
  assert.notEqual(uci(guarded), 'd1d5');
});

test('draws: stalemate is avoided when winning, repetition is used when losing', () => {
  const fen = '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1';
  const after = applyMove(parseFen(fen), think(fen).move);
  assert.ok(inCheck(after) || legalMoves(after).length > 0);
  // Two rooks down, but stepping to g8 repeats a position the game has seen.
  const defender = '7k/8/8/8/8/8/1R6/R6K b - - 4 1';
  const repeat = positionKey(parseFen('6k1/8/8/8/8/8/1R6/R6K w - - 0 1'));
  const found = think(defender, { seen: new Set([repeat]) });
  assert.equal(uci(found.move), 'h8g8');
  assert.equal(found.score, 0);
});

test('the fifty-move rule: a pawn move or capture is preferred to a draw', () => {
  const found = think('7k/8/8/8/8/8/P7/KR6 w - - 99 80');
  assert.ok(found.move.piece === 'P' || found.move.captured, uci(found.move));
  assert.ok(found.score > 300);
});

test('answers within its time, even when told to think very deep', () => {
  for (const fen of SAMPLES.slice(0, 3)) {
    const started = performance.now();
    const found = think(fen, { timeMs: 300, depth: 64 });
    const took = performance.now() - started;
    assert.ok(found.move && took < 900, `${Math.round(took)} ms`);
  }
  const tiny = think(SAMPLES[1], { timeMs: 1 });
  assert.ok(tiny.move);
});

test('looks far ahead in a quiet middle game', () => {
  assert.ok(think(SAMPLES[0], { timeMs: 1500 }).depth >= 9);
});

test('a finished position gets no move, and the position is not changed', () => {
  const mate = parseFen('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3');
  assert.equal(createMaster().search(mate, { timeMs: 100 }), null);
  const position = parseFen(SAMPLES[0]);
  const copy = JSON.stringify(position);
  createMaster().search(position, { timeMs: 100 });
  assert.equal(JSON.stringify(position), copy);
});

test('plays whole games against itself using only legal moves', () => {
  const master = createMaster();
  const random = seeded(11);
  for (let n = 0; n < 3; n += 1) {
    const game = new Game();
    for (let ply = 0; ply < 160 && !game.status().over; ply += 1) {
      const found = master.search(game.position, { timeMs: 15, random });
      const { from, to, promotion } = found.move;
      const asked = { from: squareName(from), to: squareName(to), promotion: promotion ?? undefined };
      assert.ok(game.play(asked), `${n} ${ply} ${uci(found.move)}`);
    }
  }
});
