import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseFen, applyMove, legalMoves, inCheck, toSan, squareIndex, squareName,
} from '../../src/engine/index.js';
import { topics, loadLesson } from '../../src/learn/catalog.js';
import { findMove } from '../../src/learn/moves.js';
import { finalPosition } from '../../src/learn/watch.js';
import { gains } from './material.js';

const strategy = () => topics().filter(t => t.section === 'strategy');
const pawnFiles = (board, pawn) => board.flatMap((piece, i) => (piece === pawn ? [i % 8] : []));
const squaresWith = (board, test_) => board.flatMap((piece, i) => (test_(piece, i) ? [squareName(i)] : []));

test('every one of the 78 topics now has a lesson that loads', async () => {
  assert.equal(topics().filter(t => t.file).length, 78);
  for (const topic of topics()) assert.ok(await loadLesson(topic.id), topic.id);
});

test('a strategy move never gives material away', async () => {
  let checked = 0;
  for (const topic of strategy()) {
    for (const task of (await loadLesson(topic.id)).tries.filter(t => t.goal === 'move')) {
      const list = gains(parseFen(task.fen), 4);
      for (const answer of task.accept) {
        const { gain } = list.find(m => m.move === answer);
        assert.ok(gain >= 0, `${topic.id}: ${answer} loses ${gain}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked >= 8, `${checked}`);
});

const task = async (id, i = 0) => (await loadLesson(id)).tries[i];

test('the isolated and doubled pawns tapped really are', async () => {
  const isolated = await task('pawn-structures', 0);
  const board = parseFen(isolated.fen).board;
  const files = pawnFiles(board, 'P');
  assert.deepEqual(isolated.squares, squaresWith(board,
    (p, i) => p === 'P' && !files.includes(i % 8 - 1) && !files.includes(i % 8 + 1)));
  const doubled = await task('pawn-structures', 1);
  const other = parseFen(doubled.fen).board;
  const all = pawnFiles(other, 'P');
  assert.deepEqual([...doubled.squares].sort(), squaresWith(other,
    (p, i) => p === 'P' && all.filter(f => f === i % 8).length > 1).sort());
});

test('the open file has no pawn, and the rook goes to it', async () => {
  const first = await task('open-files', 0);
  const { board } = parseFen(first.fen);
  const taken = new Set([...pawnFiles(board, 'P'), ...pawnFiles(board, 'p')]);
  for (const uci of first.accept) assert.ok(!taken.has(squareIndex(uci.slice(2)) % 8), uci);
});

// Whether a pawn of `colour` guards the square now, or could after advancing.
function pawnCanGuard(board, name, colour) {
  const square = squareIndex(name);
  const [file, rank] = [square % 8, Math.floor(square / 8)];
  return board.some((piece, i) => piece === (colour === 'w' ? 'P' : 'p')
    && Math.abs(i % 8 - file) === 1
    && (colour === 'w' ? Math.floor(i / 8) < rank : Math.floor(i / 8) > rank));
}

test('the outpost is guarded by our pawn and out of reach of theirs', async () => {
  const post = await task('outposts', 0);
  const { board } = parseFen(post.fen);
  for (const name of post.squares) {
    assert.equal(pawnCanGuard(board, name, 'b'), false, name);
    const s = squareIndex(name);
    assert.ok([s - 9, s - 7].some(i => board[i] === 'P'), `${name} has no pawn behind it`);
  }
});

test('the weak squares cannot be guarded by a black pawn again', async () => {
  const holes = await task('weak-squares', 0);
  const { board } = parseFen(holes.fen);
  for (const name of holes.squares) assert.equal(pawnCanGuard(board, name, 'b'), false, name);
});

test('the pin can be stopped: after our move the bishop is lost on g4', async () => {
  const stop = await task('prevention', 1);
  const after = applyMove(parseFen(stop.fen), findMove(parseFen(stop.fen), stop.accept[0]));
  const bishop = applyMove(after, findMove(after, 'c8g4'));
  assert.ok(findMove(bishop, 'h3g4'));
});

test('the mate that is warned about is really threatened, and really stopped', async () => {
  const lesson = await loadLesson('attack-defence');
  const threat = lesson.tries[0];
  const position = parseFen(threat.fen);
  const asBlack = { ...position, turn: 'b' };
  const mate = findMove(asBlack, 'd5g2');
  const after = applyMove(asBlack, mate);
  assert.ok(inCheck(after) && legalMoves(after).length === 0);
  const blocked = finalPosition(lesson.watch[3]);
  assert.equal(legalMoves(blocked).some(m => {
    const next = applyMove(blocked, m);
    return inCheck(next) && legalMoves(next).length === 0;
  }), false);
});

test('both famous games are shown move for move and end as they did', async () => {
  const { watch } = await loadLesson('champions');
  const record = step => {
    let position = parseFen(step.fen);
    return step.line.map(uci => {
      const move = findMove(position, uci);
      const san = toSan(position, move);
      position = applyMove(position, move);
      return san;
    });
  };
  const opera = [...record(watch[4]), ...record(watch[5])];
  assert.equal(opera.length, 33);
  assert.equal(opera.at(-1), 'Rd8#');
  assert.deepEqual(finalPosition(watch[4]).board, parseFen(watch[5].fen).board);
  const immortal = record(watch[6]);
  assert.equal(immortal.length, 45);
  assert.equal(immortal.at(-1), 'Be7#');
});
