// Claims made in lesson words that a position can prove or disprove.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen, squareName } from '../../src/engine/index.js';
import { loadLesson } from '../../src/learn/catalog.js';

const dark = square => ((square % 8) + (square >> 3)) % 2 === 0;
const bishopColours = fen => {
  const { board } = parseFen(fen);
  return [board.indexOf('B'), board.indexOf('b')].map(dark);
};

test('the bishops said to share a colour do, and the opposite ones do not', async () => {
  const { watch } = await loadLesson('minor-piece-endings');
  const same = watch.find(step => /on the same colour/.test(step.say));
  const [a, b] = bishopColours(same.fen);
  assert.equal(a, b, same.fen);
  const opposite = watch.find(step => /opposite colours/.test(step.say));
  const [c, d] = bishopColours(opposite.fen);
  assert.notEqual(c, d, opposite.fen);
});

// The pawns of `colour` with none of their own on the files beside them.
function isolated(fen, pawn) {
  const { board } = parseFen(fen);
  const files = board.flatMap((piece, i) => (piece === pawn ? [i % 8] : []));
  return board.flatMap((piece, i) => (piece === pawn
    && !files.includes(i % 8 - 1) && !files.includes(i % 8 + 1) ? [squareName(i)] : []));
}

test('the weak pawn in the planning lesson really has no neighbour', async () => {
  const { watch, tries } = await loadLesson('planning');
  const marked = watch.find(step => step.marks?.includes('d5'));
  assert.deepEqual(isolated(marked.fen, 'p'), ['d5']);
  const task = tries.find(t => t.squares?.includes('d5'));
  assert.deepEqual(isolated(task.fen, 'p'), task.squares);
});

test('the same rank is called by one name in the Philidor lesson', async () => {
  const { watch, tries } = await loadLesson('philidor');
  assert.match(watch[1].say, /sixth rank/);
  assert.match(tries[0].say, /sixth rank/);
});
