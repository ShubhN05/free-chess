import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, START_FEN } from '../../src/engine/index.js';
import {
  capturedPieces, moveRows, statusText, resultText, hintText,
} from '../../src/screens/play/view-model.js';
import text from '../../content/play.js';
import { run } from '../helpers.js';

test('captured pieces and move list', () => {
  const g = new Game(); run(g, 'e2e4 d7d5 e4d5 d8d5');
  assert.deepEqual(capturedPieces(g.history()), { w: ['p'], b: ['P'] });
  assert.deepEqual(moveRows(START_FEN, g.history()),
    [{ number: 1, white: 'e4', black: 'd5' }, { number: 2, white: 'exd5', black: 'Qxd5' }]);
});

test('captured pieces are listed strongest first', () => {
  const history = ['p', 'r', 'n', 'q', 'b'].map(captured => ({ piece: 'P', captured }));
  assert.deepEqual(capturedPieces(history).w, ['q', 'r', 'b', 'n', 'p']);
});

test('a half-played move and an empty game', () => {
  const g = new Game(); run(g, 'e2e4');
  assert.deepEqual(moveRows(START_FEN, g.history()), [{ number: 1, white: 'e4', black: '' }]);
  assert.deepEqual(moveRows(START_FEN, []), []);
});

test('a game that starts with Black', () => {
  const fen = '4k3/8/8/8/8/8/8/4K2R b - - 0 5';
  const g = new Game(fen); run(g, 'e8d7');
  assert.deepEqual(moveRows(fen, g.history()), [{ number: 5, white: '…', black: 'Kd7' }]);
});

test('results against the computer say who won', () => {
  const won = { over: true, result: 'w', reason: 'checkmate', check: true };
  const you = { type: 'computer', level: 'easy', human: 'w' };
  assert.equal(resultText(won, 'b', you), 'You win. White wins by checkmate.');
  assert.equal(resultText(won, 'b', { ...you, human: 'b' }), 'The computer wins. White wins by checkmate.');
  assert.equal(resultText({ over: true, result: 'draw', reason: 'stalemate', check: false }, 'b', you),
    'Draw by stalemate.');
  assert.equal(resultText(won, 'b', { type: 'friend' }), 'White wins by checkmate.');
  assert.equal(resultText({ over: false, result: null, reason: null, check: false }, 'w', you), 'White to move');
});

test('status text', () => {
  const s = (over, result, reason, check = false) => ({ over, result, reason, check });
  assert.equal(statusText(s(false, null, null), 'w'), 'White to move');
  assert.equal(statusText(s(false, null, null, true), 'b'), 'Black to move (check)');
  assert.equal(statusText(s(true, 'b', 'checkmate'), 'w'), 'Black wins by checkmate.');
  assert.equal(statusText(s(true, 'w', 'resignation'), 'b'), 'Black resigned. White wins.');
  assert.equal(statusText(s(true, 'b', 'resignation'), 'w'), 'White resigned. Black wins.');
  const draws = {
    stalemate: 'Draw by stalemate.',
    'dead-position': 'Draw: checkmate is impossible.',
    fivefold: 'Draw: same position five times.',
    seventyfive: 'Draw: 75 moves each without a capture or pawn move.',
    threefold: 'Draw: same position three times.',
    fifty: 'Draw: 50 moves each without a capture or pawn move.',
    agreement: 'Draw agreed.',
    resignation: 'Draw: the other side cannot checkmate.',
  };
  for (const [reason, text] of Object.entries(draws))
    assert.equal(statusText(s(true, 'draw', reason), 'w'), text);
});

test('resigning to the computer reads clearly', () => {
  const lost = { over: true, result: 'b', reason: 'resignation', check: false };
  assert.equal(resultText(lost, 'w', { type: 'computer', level: 'easy', human: 'w' }),
    'You resigned. The computer wins.');
  assert.equal(resultText(lost, 'w', { type: 'friend' }), 'White resigned. Black wins.');
});

test('a hint is also written in words', () => {
  const { board } = new Game().position;
  assert.equal(hintText({ from: 6, to: 21 }, board), 'Hint: move the knight from g1 to f3.');
  assert.equal(hintText(null, board), '');
});

test('each computer level has a short description', () => {
  assert.deepEqual(Object.keys(text.setup.levelHints), Object.keys(text.setup.levels));
  for (const words of Object.values(text.setup.levelHints)) assert.ok(words.length > 3 && words.length < 24);
});
