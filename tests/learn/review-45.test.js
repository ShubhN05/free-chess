// Findings of the second reviewer on lessons 38-78, pinned so they stay fixed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFen, applyMove, legalMoves, inCheck, toSan,
} from '../../src/engine/index.js';
import { loadLesson } from '../../src/learn/catalog.js';
import { findMove, uciOf } from '../../src/learn/moves.js';
import { finalPosition } from '../../src/learn/watch.js';
import { balance } from './material.js';

const isMate = position => inCheck(position) && legalMoves(position).length === 0;
const mating = position => legalMoves(position).filter(m => isMate(applyMove(position, m))).map(uciOf);
// Pieces of one colour on each file.
const files = (board, piece) => board.flatMap((p, i) => (p === piece ? [i % 8] : []));

test('the attack lesson mates where it says: on h7, shown and asked', async () => {
  const { watch, tries } = await loadLesson('attack-defence');
  const task = tries.find(t => t.goal === 'mate');
  assert.deepEqual(mating(parseFen(task.fen)), ['d3h7']);
  assert.ok(isMate(finalPosition(watch[1])));
});

test('"a knight ahead" is a knight ahead on the board shown', async () => {
  const { watch } = await loadLesson('calculation');
  const step = watch.find(s => /knight ahead/.test(s.say));
  const end = finalPosition(step);
  assert.equal(balance({ ...end, turn: 'w' }), 3, step.say);
});

test('advice after a right first move fits every right first move', async () => {
  const { tries } = await loadLesson('calculation');
  assert.doesNotMatch(tries.find(t => t.goal === 'mate').wrongLater, /bishop/);
});

test('the deflection shown and asked is the only quick way to mate', async () => {
  const { watch, tries } = await loadLesson('deflection-decoy');
  const task = tries.find(t => t.goal === 'mate');
  const position = parseFen(task.fen);
  assert.deepEqual(mating(position), []);
  const forcing = legalMoves(position).filter((first) => {
    const after = applyMove(position, first);
    const replies = legalMoves(after);
    return replies.length > 0 && replies.every(r => mating(applyMove(after, r)).length > 0);
  }).map(uciOf);
  assert.deepEqual(forcing, ['c1c8']);
  assert.ok(isMate(finalPosition(watch[1])));
  assert.ok(watch.every(step => !/at once/.test(step.say)));
});

test('zugzwang is claimed only for the side it applies to', async () => {
  const { watch } = await loadLesson('zugzwang-fortress');
  assert.ok(watch.every(step => !/whoever/i.test(step.say)));
});

test('wrong-answer words no longer say untrue things', async () => {
  const words = async (id, i) => (await loadLesson(id)).tries[i].wrong;
  assert.doesNotMatch(await words('queen-endings', 0), /pin/i);
  assert.doesNotMatch(await words('active-king', 1), /pawn gets away/i);
  assert.doesNotMatch(await words('minor-piece-endings', 1), /or the pawn/);
  assert.match(await words('good-bad-bishops', 1), /f4 or g5/);
  assert.match(await words('philidor', 1), /further down/);
  assert.match((await loadLesson('skewer')).checks[1].explain, /your checking piece/);
});

test('instructions rule out the moves that are refused', async () => {
  assert.match((await loadLesson('centre-space')).tries[1].say, /centre square/);
  assert.match((await loadLesson('prevention')).tries[1].say, /pawn move/);
});

test('boards show what the words speak of', async () => {
  const step = async (id, words) => (await loadLesson(id)).watch.find(s => words.test(s.say));
  const forks = await step('fork', /Forks with check/);
  assert.ok(inCheck(parseFen(forks.fen)), 'a check on the board');
  const two = parseFen((await step('open-files', /Two rooks/)).fen).board;
  const rooks = files(two, 'R');
  assert.equal(rooks.length, 2);
  assert.equal(rooks[0], rooks[1]);
  const far = parseFen((await step('centre-space', /pushed too far/)).fen).board;
  assert.ok(far.some((p, i) => p === 'P' && i >= 32), 'a pawn past the middle');
  const tempo = parseFen((await step('initiative', /tempo/)).fen).board;
  assert.equal(tempo[18], 'N', 'the knight has already come to c3');
  const shelter = parseFen((await step('king-safety', /middle game/)).fen).board;
  assert.ok(shelter.includes('Q') && shelter.includes('q'), 'a middle game has queens');
});

test('"after these moves" and the outside passer are explained', async () => {
  const queen = await loadLesson('queen-endings');
  assert.match(queen.watch[2].say, /^After these moves/);
  const passed = await loadLesson('passed-pawns');
  assert.ok(passed.watch.some(step => /outside/.test(step.say)));
});

test('advice with exceptions says "usually" or "often" or "can"', async () => {
  const says = async (id, words) => (await loadLesson(id)).watch.find(s => words.test(s.say)).say;
  assert.match(await says('pawn-structures', /Connected pawns/), /can protect/);
  assert.match(await says('minor-piece-endings', /open boards/), /usually/);
  assert.match(await says('king-safety', /endgame/i), /usually/);
  assert.match(await says('planning', /target/), /often/);
});

test('the famous games come in short parts, each with its own words', async () => {
  const { watch } = await loadLesson('champions');
  for (const step of watch) assert.ok((step.line?.length ?? 0) <= 23, `${step.line?.length}: ${step.say}`);
  // Each part starts where the one before it ended.
  for (const [a, b] of [[2, 3], [3, 4], [5, 6], [6, 7]])
    assert.deepEqual(parseFen(watch[b].fen).board, finalPosition(watch[a]).board, `${a} to ${b}`);
  const last = position => toSan(parseFen(position.fen), findMove(parseFen(position.fen), position.line[0]));
  assert.equal(last(watch[4]), 'Qb8+');
});
