// The small neural network that judges positions: kept up to date move by move,
// it must always give what a full recount would give.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, applyMove, legalMoves, toFen,
} from '../../src/engine/index.js';
import { fromEngine, toUci } from '../../src/bot/master/position.js';
import { createJudge } from '../../src/bot/grand/judge.js';
import {
  INPUTS, BUCKETS, feature, mirrorFor, readNet, writeNet,
} from '../../src/bot/grand/network.js';
import { createMaster } from '../../src/bot/master/search.js';
import { seeded } from '../helpers.js';

// A network of random numbers is as good as any for checking the bookkeeping.
function randomNet(hidden = 16, seed = 5) {
  const random = seeded(seed);
  const list = (n, most) => Int16Array.from({ length: n }, () => Math.round((random() * 2 - 1) * most));
  return {
    hidden,
    weights: list(INPUTS * hidden, 60),
    biases: list(hidden, 120),
    outputs: list(BUCKETS * hidden * 2, 64),
    shifts: list(BUCKETS, 3000),
  };
}

const mirrored = (fen) => {
  const [rows, turn, castling, ep, ...rest] = fen.split(' ');
  const swap = text => text.replace(/[a-z]/gi, c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));
  const rights = castling === '-' ? '-' : [...'KQkq'].filter(c => swap(castling).includes(c)).join('');
  return [swap(rows.split('/').reverse().join('/')), turn === 'w' ? 'b' : 'w', rights,
    ep === '-' ? '-' : ep[0] + (9 - Number(ep[1])), ...rest].join(' ');
};

const STARTS = [START_FEN, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  '8/PPPk4/8/8/8/8/4Kppp/8 w - - 0 1', '8/8/8/8/k2pP2R/8/8/4K3 b - e3 0 1',
  '4k3/8/8/8/8/8/8/3QK3 w - - 0 1', '8/8/3k4/8/3K4/8/4P3/8 w - - 0 1'];

test('there is one input for each kind of piece on each square, for each side', () => {
  assert.equal(INPUTS, 768);
  const seen = new Set();
  for (let piece of [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14]) {
    for (let square = 0; square < 64; square += 1) seen.add(feature(0, piece, square, 0));
  }
  assert.equal(seen.size, 768);
  assert.ok([...seen].every(i => i >= 0 && i < 768));
  // Black sees its own pieces as White sees White's.
  assert.equal(feature(1, 9, 60, 0), feature(0, 1, 4, 0));
  // A king on the right half turns that side's view left to right.
  assert.deepEqual([mirrorFor(0, 4), mirrorFor(0, 3), mirrorFor(1, 62), mirrorFor(1, 57)], [7, 0, 7, 0]);
});

test('move by move it matches a full recount, through captures, castling and null moves', () => {
  const net = randomNet();
  const judge = createJudge(net);
  const random = seeded(17);
  let compared = 0;
  for (let game = 0; game < 80; game += 1) {
    const board = fromEngine(parseFen(STARTS[game % STARTS.length]));
    const made = [];
    for (let step = 0; step < 220; step += 1) {
      const choice = random();
      if (choice < 0.18 && made.length) {
        // Back up one or several moves, as a search does.
        const back = 1 + Math.floor(random() * 4);
        for (let i = 0; i < back && made.length; i += 1) {
          if (made.pop()) board.unmake(); else board.unmakeNull();
        }
      } else if (choice < 0.22 && !board.inCheck()) {
        board.makeNull();
        made.push(false);
      } else {
        const moves = board.legal();
        if (!moves.length || made.length > 140) continue;
        board.make(moves[Math.floor(random() * moves.length)]);
        made.push(true);
      }
      // Judged only now and then, so that several moves must be caught up at once.
      if (random() < 0.55) {
        assert.equal(judge.evaluate(board), createJudge(net).evaluate(board),
          `game ${game}, step ${step}: ${made.length} moves, ${board.board.join()}`);
        compared += 1;
      }
    }
  }
  assert.ok(compared > 5000, `${compared}`);
});

test('both colours are judged the same way', () => {
  const judge = createJudge(randomNet(24, 9));
  const random = seeded(3);
  for (const start of STARTS) {
    let position = parseFen(start);
    for (let ply = 0; ply < 80; ply += 1) {
      const fen = toFen(position);
      assert.equal(judge.evaluate(fromEngine(position)), judge.evaluate(fromEngine(parseFen(mirrored(fen)))), fen);
      const moves = legalMoves(position);
      if (!moves.length) break;
      position = applyMove(position, moves[Math.floor(random() * moves.length)]);
    }
  }
});

test('a network can be written as text and read back', () => {
  const net = randomNet(8, 2);
  const back = readNet(writeNet(net));
  for (const part of ['weights', 'biases', 'outputs', 'shifts']) assert.deepEqual(back[part], net[part], part);
  assert.equal(back.hidden, 8);
  assert.throws(() => readNet({ hidden: 8, data: 'AAAA' }), /network/);
});

test('scores stay sensible even on a board filled by hand', () => {
  const judge = createJudge(randomNet(16, 4));
  for (const fen of ['rnbqkbnr/qqqqqqqq/qqqqqqqq/8/8/QQQQQQQQ/QQQQQQQQ/RNBQKBNR w KQkq - 0 1',
    '8/8/8/8/8/8/4P3/4K3 w - - 0 1', '4k3/4p3/8/8/8/8/8/8 b - - 0 1']) {
    const score = judge.evaluate(fromEngine(parseFen(fen)));
    assert.ok(Number.isInteger(score) && Math.abs(score) <= 30000, `${score}`);
  }
});

test('the search can use a different judge', () => {
  let asked = 0;
  const master = createMaster({ judge: { evaluate: () => { asked += 1; return 0; } } });
  const found = master.search(parseFen(START_FEN), { timeMs: 60, random: seeded(1) });
  assert.ok(asked > 100 && found.move);
  assert.ok(toUci(fromEngine(parseFen(START_FEN)).legal()[0]));
});
