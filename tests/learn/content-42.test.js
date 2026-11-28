import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFen, toFen, applyMove, legalMoves, inCheck, toSan, START_FEN,
} from '../../src/engine/index.js';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { findMove, uciOf } from '../../src/learn/moves.js';

// The names and first moves every openings lesson set must cover.
const OPENINGS = [
  ['Italian Game', 'e4 e5 Nf3 Nc6 Bc4'],
  ['Giuoco Piano', 'e4 e5 Nf3 Nc6 Bc4 Bc5'],
  ['Two Knights Defence', 'e4 e5 Nf3 Nc6 Bc4 Nf6'],
  ['Evans Gambit', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4'],
  ['Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5'],
  ['Berlin Defence', 'e4 e5 Nf3 Nc6 Bb5 Nf6'],
  ['Scotch Game', 'e4 e5 Nf3 Nc6 d4'],
  ['Four Knights Game', 'e4 e5 Nf3 Nc6 Nc3 Nf6'],
  ['Petrov Defence', 'e4 e5 Nf3 Nf6'],
  ['Philidor Defence', 'e4 e5 Nf3 d6'],
  ['King’s Gambit', 'e4 e5 f4'],
  ['Vienna Game', 'e4 e5 Nc3'],
  ['Sicilian Defence', 'e4 c5'],
  ['Sicilian Najdorf', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  ['Sicilian Dragon', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
  ['Sicilian Sveshnikov', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5'],
  ['French Defence', 'e4 e6 d4 d5'],
  ['Caro-Kann Defence', 'e4 c6 d4 d5'],
  ['Scandinavian Defence', 'e4 d5'],
  ['Pirc Defence', 'e4 d6 d4 Nf6 Nc3 g6'],
  ['Modern Defence', 'e4 g6'],
  ['Alekhine Defence', 'e4 Nf6'],
  ['Queen’s Gambit', 'd4 d5 c4'],
  ['Queen’s Gambit Declined', 'd4 d5 c4 e6'],
  ['Queen’s Gambit Accepted', 'd4 d5 c4 dxc4'],
  ['Slav Defence', 'd4 d5 c4 c6'],
  ['London System', 'd4 d5 Bf4'],
  ['King’s Indian Defence', 'd4 Nf6 c4 g6 Nc3 Bg7'],
  ['Grünfeld Defence', 'd4 Nf6 c4 g6 Nc3 d5'],
  ['Nimzo-Indian Defence', 'd4 Nf6 c4 e6 Nc3 Bb4'],
  ['Queen’s Indian Defence', 'd4 Nf6 c4 e6 Nf3 b6'],
  ['Benoni Defence', 'd4 Nf6 c4 c5 d5'],
  ['Benko Gambit', 'd4 Nf6 c4 c5 d5 b5'],
  ['Dutch Defence', 'd4 f5'],
  ['Catalan Opening', 'd4 Nf6 c4 e6 g3'],
  ['English Opening', 'c4'],
  ['Réti Opening', 'Nf3 d5 c4'],
  ['King’s Indian Attack', 'Nf3 d5 g3'],
  ['Bird’s Opening', 'f4'],
];

function sanOf(fen, line) {
  let position = parseFen(fen);
  return line.map(uci => {
    const move = findMove(position, uci);
    const san = toSan(position, move);
    position = applyMove(position, move);
    return san;
  }).join(' ');
}

test('all 39 openings are shown with their moves, idea and plan', async () => {
  assert.equal(OPENINGS.length, 39);
  const steps = [];
  for (const topic of topics().filter(t => t.section === 'openings')) {
    steps.push(...(await loadLesson(topic.id))?.watch ?? []);
  }
  for (const [name, moves] of OPENINGS) {
    const step = steps.find(s => s.say.startsWith(`${name}:`));
    assert.ok(step, name);
    assert.equal(toFen(parseFen(step.fen)), START_FEN, name);
    assert.ok(`${sanOf(step.fen, step.line)} `.startsWith(`${moves} `),
      `${name}: ${sanOf(step.fen, step.line)}`);
    assert.match(step.say, /Plan:/, name);
  }
});

const VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };
const worth = piece => (piece ? VALUE[piece.toUpperCase()] : 0);
const mates = position => legalMoves(position).some(move => {
  const after = applyMove(position, move);
  return inCheck(after) && legalMoves(after).length === 0;
});

const captures = position => legalMoves(position).filter(move => move.captured);
const gain = (position, move, after) => worth(move.captured) - after(applyMove(position, move), move.to);

// What the side to move wins by taking back on one square (it may also stop).
const exchange = (position, square) => Math.max(0, ...captures(position)
  .filter(move => move.to === square)
  .map(move => gain(position, move, exchange)));

// Whether the move lets the other side win more by an exchange than the move took.
const givesAway = (position, move) => {
  const after = applyMove(position, move);
  return Math.max(0, ...captures(after).map(reply => gain(after, reply, exchange)))
    > worth(move.captured);
};

test('stopping a mate: right answers stop it safely, refused ones do not', async () => {
  const tasks = [];
  for (const topic of topics().filter(t => t.section === 'checkmates')) {
    tasks.push(...((await loadLesson(topic.id))?.tries ?? []).filter(task => task.defend));
  }
  assert.ok(tasks.length >= 2);
  for (const task of tasks) {
    const position = parseFen(task.fen);
    const good = legalMoves(position)
      .filter(move => !mates(applyMove(position, move)) && !givesAway(position, move))
      .map(uciOf);
    assert.deepEqual([...task.accept].sort(), good.sort(), task.say);
  }
});

test('a mate task says how many moves it takes, and that is the quickest way', async () => {
  for (const topic of topics().filter(t => t.section === 'checkmates')) {
    const lesson = await loadLesson(topic.id);
    for (const task of lesson?.tries ?? []) {
      if (task.goal === 'mate' && task.moves === 2) {
        assert.equal(mates(parseFen(task.fen)), false, `${topic.id}: mate in one is already there`);
      }
    }
  }
});
