import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, parseFen, applyMove, toSan, squareIndex,
} from '../../src/engine/index.js';
import { search } from '../../src/bot/search.js';
import { evaluate } from '../../src/bot/evaluate.js';
import { findMove } from '../../src/learn/moves.js';

const after = line => line.split(' ')
  .reduce((position, uci) => applyMove(position, findMove(position, uci)), parseFen(START_FEN));

// Whether the move puts a piece right in front of an unmoved d or e pawn.
function blocks(position, move) {
  const white = position.turn === 'w';
  const file = move.to % 8;
  return (file === 3 || file === 4) && move.to >> 3 === (white ? 2 : 5)
    && move.piece.toUpperCase() !== 'P'
    && position.board[move.to + (white ? -8 : 8)] === (white ? 'P' : 'p');
}

// Found on the live site: after 1.e4 Nf6 the Hint was 2.Bd3.
test('early on, no piece is put in front of its own centre pawn', () => {
  for (const line of ['e2e4 g8f6', 'e2e4 b8c6', 'e2e4 c7c5', 'e2e4 d7d6', 'd2d4 d7d5',
    'e2e4 e7e5 g1f3 b8c6']) {
    const position = after(line);
    for (const depth of [3, 5, 6]) {
      const { move } = search(position,
        { depth, quiet: true, drawAware: true, timeMs: 60000, random: () => 0.5 });
      assert.equal(blocks(position, move), false,
        `${line}, depth ${depth}: ${toSan(position, move)}`);
    }
  }
});

test('a piece in front of a centre pawn costs more than it gains', () => {
  const home = parseFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -');
  const blocked = applyMove(home, findMove(home, 'f1d3'));
  const free = applyMove(home, findMove(home, 'f1e2'));
  // Seen by Black, who moves next: a higher score means White did worse.
  assert.ok(evaluate(blocked) > evaluate(free), `${evaluate(blocked)} ${evaluate(free)}`);
  assert.equal(squareIndex('d3'), 19);
});

test('once the centre pawn has moved the square is as good as any', () => {
  const moved = parseFen('4k3/8/8/8/3P4/3B4/8/4K3 w - -');
  const aside = parseFen('4k3/8/8/8/2P5/3B4/8/4K3 w - -');
  assert.ok(evaluate(moved) >= evaluate(aside) - 20);
});
