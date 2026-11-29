// The trained network that ships with the game: it must give the same answers
// as the program that trained it, and know the plainest things about chess.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { START_FEN, parseFen } from '../../src/engine/index.js';
import { fromEngine } from '../../src/bot/master/position.js';
import { createJudge, output } from '../../src/bot/grand/judge.js';
import { readNet, bucketOf } from '../../src/bot/grand/network.js';
import { NET } from '../../src/bot/grand/net.js';

const net = readNet(NET);
// [side to move, White's view of the inputs, Black's view, the trainer's score]
const CHECKS = JSON.parse(readFileSync(new URL('./grand-net.checks.json', import.meta.url), 'utf8'));

function sum(inputs) {
  const list = Int32Array.from(net.biases);
  for (const input of inputs) {
    for (let i = 0; i < net.hidden; i += 1) list[i] += net.weights[input * net.hidden + i];
  }
  return list;
}

test('the game scores positions as the trainer did', () => {
  assert.ok(CHECKS.length >= 20);
  for (const [side, white, black, expected] of CHECKS) {
    const views = [sum(white), sum(black)];
    const score = output(net, views[side], 0, views[side ^ 1], 0, bucketOf(white.length));
    // Storing whole numbers in the game moves a score a little.
    const allowed = 30 + Math.abs(expected) * 0.04;
    assert.ok(Math.abs(score - expected) <= allowed, `${score} against ${expected}`);
  }
});

const judged = fen => createJudge(net).evaluate(fromEngine(parseFen(fen)));

test('it knows a level start from a missing queen or rook', () => {
  assert.ok(Math.abs(judged(START_FEN)) < 150, `start ${judged(START_FEN)}`);
  for (const [name, fen] of [
    ['queen', 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'],
    ['rook', '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1'],
  ]) {
    assert.ok(judged(fen) > 250, `White a ${name} up: ${judged(fen)}`);
    assert.ok(judged(fen.replace(' w ', ' b ')) < -250, `Black, a ${name} down, to move`);
  }
});
