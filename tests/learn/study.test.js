// Full study files: their shape, finding them, and Review.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFen, toFen } from '../../src/engine/index.js';
import { validateStudy } from '../../src/learn/study-check.js';
import {
  topics, findTopic, loadLesson, studies, findStudy, loadStudy,
} from '../../src/learn/catalog.js';
import { createQuestion } from '../../src/learn/question.js';

export const small = () => ({
  id: 'small',
  ideas: [{ say: 'Start.' }, { line: ['d2d4'], say: 'A pawn in the centre.', arrows: [['d4', 'e5']], marks: ['e5'] }],
  moves: {
    intro: 'The moves.',
    main: [{ move: 'd2d4', say: 'Centre.' }, { move: 'd7d5', say: 'Black too.' }, { move: 'c1f4', say: 'Bishop out.' }],
    sides: [{ id: 'kings-indian', title: 'The g6 set-up', at: 1, moves: [{ move: 'g8f6', say: 'Knight.' }, { move: 'c1f4', say: 'Bishop.' }] }],
  },
  game: {
    title: 'A v B', event: 'Somewhere, 2000', result: '1-0', intro: 'Watch.',
    moves: ['d2d4', 'g8f6', 'c1f4', 'e7e6'],
    notes: { 1: 'Black waits.' },
    asks: { 2: { why: 'Out before e3.', tempting: [{ move: 'e2e3', why: 'Shuts the bishop in.', reply: 'd7d5' }] } },
  },
  tests: [{
    line: ['d2d4', 'd7d5'], say: 'Develop.', answer: 'c1f4', why: 'Outside the chain.',
    tempting: [{ move: 'e2e3', why: 'Shuts the bishop in.' }, { move: 'g2g4', why: 'Loses a pawn.', reply: 'c8g4' }],
  }],
});

test('a good study is accepted', () => {
  assert.deepEqual(validateStudy(small()), []);
});

test('bad studies are explained', () => {
  const long = Array(61).fill('word').join(' ');
  for (const [what, spoil] of [
    ['no id', s => { delete s.id; }],
    ['no ideas', s => { s.ideas = []; }],
    ['long note', s => { s.moves.main[0].say = long; }],
    ['bad idea line', s => { s.ideas[1].line = ['d2d5']; }],
    ['bad square', s => { s.ideas[1].marks = ['z9']; }],
    ['illegal main move', s => { s.moves.main[1].move = 'd7d4'; }],
    ['side from nowhere', s => { s.moves.sides[0].at = 9; }],
    ['side same as main', s => { s.moves.sides[0].moves = [{ move: 'd7d5', say: 'x' }]; }],
    ['two sides alike', s => { s.moves.sides.push(s.moves.sides[0]); }],
    ['illegal game move', s => { s.game.moves[3] = 'e7e4'; }],
    ['ask for Black', s => { s.game.asks = { 1: s.game.asks[2] }; }],
    ['ask past the end', s => { s.game.asks = { 8: s.game.asks[2] }; }],
    ['tempting is the played move', s => { s.game.asks[2].tempting[0].move = 'c1f4'; }],
    ['illegal tempting', s => { s.tests[0].tempting[0].move = 'e2e5'; }],
    ['illegal reply', s => { s.tests[0].tempting[1].reply = 'c8a6'; }],
    ['illegal answer', s => { s.tests[0].answer = 'c1h8'; }],
    ['nothing tempting in a test', s => { s.tests[0].tempting = []; }],
    ['same tempting twice', s => { s.tests[0].tempting[1] = { move: 'e2e3', why: 'Again.' }; }],
  ]) {
    const study = small();
    spoil(study);
    assert.ok(validateStudy(study).length > 0, what);
  }
  assert.ok(validateStudy(null).length > 0);
});

test('the London System study is listed apart from the numbered topics', async () => {
  assert.deepEqual(studies().map(s => [s.id, s.title, s.section]), [['london-system', 'London System', 'openings']]);
  assert.equal(findStudy('london-system').title, 'London System');
  assert.equal(findStudy('rook'), null);
  assert.equal(findStudy('__proto__'), null);
  assert.equal(findTopic('london-system'), null);
  assert.equal(topics().length, 78);
  const study = await loadStudy('london-system');
  assert.equal(study?.id, 'london-system');
  assert.deepEqual(validateStudy(study), []);
  assert.equal(await loadStudy('nope'), null);
  assert.equal(await loadStudy('london-system', async () => ({ default: {} })), null);
  assert.equal(await loadStudy('london-system', async () => { throw new Error('offline'); }), null);
});

test('a test position can come back as a Review question', async () => {
  const lesson = await loadLesson('london-system', async () => ({ default: { ...small(), id: 'london-system' } }));
  assert.equal(lesson.checks.length, 1);
  const [check] = lesson.checks;
  assert.deepEqual(check.choices, ['Bf4', 'e3', 'g4']);
  assert.equal(check.answer, 0);
  assert.equal(check.explain, 'Outside the chain.');
  assert.equal(toFen(parseFen(check.fen)).split(' ')[1], 'w');
  assert.match(check.question, /Develop/);
  assert.equal(createQuestion(check, () => 0.3).view().choices.length, 3);
});
