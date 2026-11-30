import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Game, START_FEN, parseFen, applyMove } from '../../src/engine/index.js';
import { findMove } from '../../src/learn/moves.js';
import { chooseMove } from '../../src/bot/choose.js';
import { LEVELS } from '../../src/bot/levels.js';
import { LINES, bookMove } from '../../src/bot/master/book.js';
import { createStore } from '../../src/shared/storage.js';
import play from '../../content/play.js';
import { seeded, run } from '../helpers.js';

const quick = (more = {}) => ({ random: seeded(5), overrides: { timeMs: 150, ...more } });

test('there is a Master level above Hard, and the others are as before', () => {
  assert.deepEqual(Object.keys(play.setup.levels).slice(0, 4), ['easy', 'medium', 'hard', 'master']);
  assert.equal(play.setup.levels.master, 'Master');
  assert.equal(play.setup.levelHints.master, 'Very strong');
  assert.notEqual(play.setup.levelHints.hard, 'Our strongest');
  assert.equal(LEVELS.master.engine, 'master');
  assert.equal(LEVELS.master.timeMs, 3000);
  assert.deepEqual([LEVELS.easy.depth, LEVELS.medium.depth, LEVELS.hard.timeMs, LEVELS.hint.timeMs],
    [1, 3, 2000, 1000]);
  for (const level of ['easy', 'medium', 'hard', 'hint']) assert.equal(LEVELS[level].engine, undefined);
});

test('the Master choice is remembered, for a new game and a saved one', () => {
  const values = {};
  const store = createStore({
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
    removeItem: key => { delete values[key]; },
  });
  store.saveChoice({ opponent: 'computer', level: 'master', colour: 'w' });
  assert.equal(store.loadChoice().level, 'master');
  const game = new Game();
  game.play({ from: 'e2', to: 'e4' });
  store.saveGame({ id: 'x', game, mode: { type: 'computer', level: 'master', human: 'w' } });
  assert.deepEqual(store.loadGame().mode, { type: 'computer', level: 'master', human: 'w' });
});

test('every opening line in the book is legal chess', () => {
  assert.ok(LINES.length >= 30, `${LINES.length}`);
  for (const line of LINES) {
    let position = parseFen(START_FEN);
    for (const uci of line.split(' ')) {
      const move = findMove(position, uci);
      assert.ok(move, `${uci} in ${line}`);
      position = applyMove(position, move);
    }
  }
});

test('the book varies the first move and stops when the game leaves it', () => {
  const first = new Set();
  const random = seeded(2);
  for (let i = 0; i < 40; i += 1) first.add(bookMove(new Game(), random));
  assert.ok(first.size >= 2, [...first].join());
  assert.ok(['e2e4', 'd2d4', 'c2c4', 'g1f3'].includes([...first][0]));
  const odd = new Game();
  run(odd, 'a2a4 h7h5');
  assert.equal(bookMove(odd, random), null);
  // A game set up from another position has no book.
  assert.equal(bookMove(new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), random), null);
});

test('Master opens from the book at once, then thinks for itself', () => {
  const game = new Game();
  const started = performance.now();
  const opening = chooseMove(game, 'master', { random: seeded(1) });
  assert.ok(performance.now() - started < 500);
  assert.equal(opening.type, 'move');
  assert.ok(game.play(opening.move));
  const odd = new Game();
  run(odd, 'a2a4 h7h5');
  const answer = chooseMove(odd, 'master', quick());
  assert.ok(odd.play(answer.move));
});

test('Master mates, promotes, and claims or refuses draws sensibly', () => {
  assert.deepEqual(chooseMove(new Game('k7/8/1K6/8/8/8/8/7R w - - 0 1'), 'master', quick()).move,
    { from: 'h1', to: 'h8' });
  const promote = chooseMove(new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1'), 'master', quick());
  assert.equal(promote.move.promotion, 'Q');
  for (const clock of [99, 100, 120]) {
    const ahead = new Game(`7k/8/8/8/8/8/8/KR6 w - - ${clock} 80`);
    assert.equal(chooseMove(ahead, 'master', quick()).type, 'move', `at ${clock}`);
  }
  const behind = new Game('7k/8/8/8/8/8/8/KR6 b - - 100 80');
  assert.deepEqual(chooseMove(behind, 'master', quick()), { type: 'claim', move: null });
});

test('Master plays Hard without ever making an illegal move', () => {
  const random = seeded(9);
  for (const colour of ['w', 'b']) {
    const game = new Game();
    for (let ply = 0; ply < 80 && !game.status().over; ply += 1) {
      const level = game.position.turn === colour ? 'master' : 'hard';
      const answer = chooseMove(game, level, { random, overrides: { timeMs: 10 } });
      const done = answer.type === 'move' ? game.play(answer.move) : game.claimDraw(answer.move ?? undefined);
      assert.ok(done, `${level} ${ply} ${JSON.stringify(answer)}`);
    }
  }
});

test('the README names Master among the levels', () => {
  assert.match(readFileSync('README.md', 'utf8'), /Easy, Medium, Hard, Master/);
});

// A saved game edited by hand can lack a king; the rules engine accepts it.
test('Master still answers on a board with a king missing', () => {
  for (const fen of ['8/8/8/8/8/8/4P3/4K3 w - - 0 1', '4k3/4p3/8/8/8/8/8/8 b - - 0 1',
    '8/4p3/8/8/8/8/4P3/4K3 w - - 0 1', '4k3/3rp3/8/8/8/8/3RP3/8 b - - 0 1']) {
    const game = new Game(fen);
    const answer = chooseMove(game, 'master', quick());
    assert.ok(game.play(answer.move), fen);
  }
});
