import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, applyMove, legalMoves, inCheck, toFen, squareName,
} from '../../src/engine/index.js';
import { fromEngine, toUci, perft } from '../../src/bot/master/position.js';
import { seeded } from '../helpers.js';

// Move-sequence counts published on chessprogramming.org, "Perft Results".
const CASES = [
  ['start', START_FEN, [20, 400, 8902, 197281, 4865609]],
  ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['Position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['Position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['Position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
];

for (const [name, fen, counts] of CASES) {
  test(`the fast board counts the moves of ${name} exactly`, () => {
    const position = fromEngine(parseFen(fen));
    counts.forEach((expected, i) => assert.equal(perft(position, i + 1), expected, `depth ${i + 1}`));
  });
}

const engineUci = move => squareName(move.from) + squareName(move.to)
  + (move.promotion?.toLowerCase() ?? '');

// Everything the fast board keeps up to date, to compare with a fresh one.
const state = p => [p.lo, p.hi, p.pawnLo, p.mg, p.eg, p.phase, p.castling, p.ep, p.halfmove, [...p.board].join()];

const STARTS = [START_FEN, ...CASES.slice(1).map(c => c[1]),
  '8/PPPk4/8/8/8/8/4Kppp/8 w - - 0 1', '8/8/8/8/k2pP2R/8/8/4K3 b - e3 0 1'];

test('in random games it always agrees with the rules engine, and takes moves back cleanly', () => {
  const random = seeded(7);
  let seen = 0;
  for (let game = 0; game < 120; game += 1) {
    let reference = parseFen(STARTS[game % STARTS.length]);
    const fast = fromEngine(reference);
    const history = [];
    for (let ply = 0; ply < 120; ply += 1) {
      const expected = legalMoves(reference);
      const moves = fast.legal();
      assert.deepEqual(moves.map(toUci).sort(), expected.map(engineUci).sort(), toFen(reference));
      assert.equal(fast.inCheck(), inCheck(reference), toFen(reference));
      // The same as a board built from scratch.
      assert.deepEqual(state(fast), state(fromEngine(reference)), toFen(reference));
      seen += 1;
      if (!moves.length) break;
      const move = moves[Math.floor(random() * moves.length)];
      history.push(state(fast));
      assert.ok(fast.make(move));
      reference = applyMove(reference, expected.find(m => engineUci(m) === toUci(move)));
    }
    while (history.length) {
      fast.unmake();
      assert.deepEqual(state(fast), history.pop());
    }
  }
  assert.ok(seen > 5000, `${seen}`);
});

test('doing nothing and taking it back changes nothing', () => {
  const fast = fromEngine(parseFen(CASES[1][1]));
  const before = state(fast);
  fast.makeNull();
  assert.notDeepEqual([fast.lo, fast.hi], [before[0], before[1]]);
  fast.unmakeNull();
  assert.deepEqual(state(fast), before);
});

test('the captures list holds every capture and queen promotion', () => {
  for (const [, fen] of CASES) {
    const fast = fromEngine(parseFen(fen));
    const noisy = fast.legal(true).map(toUci).sort();
    const expected = legalMoves(parseFen(fen))
      .filter(m => (m.captured && (!m.promotion || m.promotion === 'Q')) || m.promotion === 'Q')
      .map(engineUci).sort();
    assert.deepEqual(noisy, expected, fen);
  }
});

// A board that knows it is not in check skips most of the legality work.
test('move counts are the same when the board knows whether it is in check', () => {
  const walk = (position, depth) => {
    position.inCheck();
    let total = 0;
    for (const move of position.legal()) {
      if (depth === 1) total += 1;
      else {
        position.make(move);
        total += walk(position, depth - 1);
        position.unmake();
      }
    }
    return total;
  };
  for (const [name, fen, counts] of CASES) {
    const depth = counts[3] < 500000 ? 4 : 3;
    assert.equal(walk(fromEngine(parseFen(fen)), depth), counts[depth - 1], name);
  }
});
