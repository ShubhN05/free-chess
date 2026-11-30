// Playing through a full study: the four parts, choosing moves and the saved place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toFen, squareIndex } from '../../src/engine/index.js';
import { createStudy } from '../../src/learn/study.js';
import { createProgress } from '../../src/learn/progress.js';
import { createStore } from '../../src/shared/storage.js';
import { small } from './study.test.js';

// A clock the test turns by hand.
function timers() {
  const waiting = new Set();
  const schedule = (run) => { waiting.add(run); return () => waiting.delete(run); };
  return {
    schedule,
    run() {
      for (const run of [...waiting]) {
        waiting.delete(run);
        run();
      }
    },
  };
}

function open(options = {}) {
  const clock = timers();
  const log = { missed: [], done: 0, place: null };
  const study = createStudy(options.study ?? small(), {
    schedule: clock.schedule,
    onPlace: (place) => { log.place = place; },
    onMiss: index => log.missed.push(index),
    onDone: () => { log.done += 1; },
    ...options,
  });
  return { study, clock, log };
}

const pieceAt = (study, name) => study.view().position.board[squareIndex(name)];
const choose = (study, from, to) => { study.tap(from); study.tap(to); };

test('the ideas, one screen after another, then on to the moves', () => {
  const { study } = open();
  assert.equal(study.view().part, 'ideas');
  assert.equal(study.view().note, 'Start.');
  assert.equal(study.view().canBack, false);
  study.next();
  assert.equal(study.view().note, 'A pawn in the centre.');
  assert.equal(pieceAt(study, 'd4'), 'P');
  assert.deepEqual(study.view().arrows, [[squareIndex('d4'), squareIndex('e5')]]);
  assert.equal(study.view().parts.find(p => p.id === 'ideas').done, true);
  study.next();
  assert.equal(study.view().part, 'moves');
  assert.equal(study.view().note, 'The moves.');
});

test('moves: step, open a side line, and come back to where it left', () => {
  const { study } = open();
  study.openPart('moves');
  assert.deepEqual(study.view().sides, []);
  study.next();
  assert.equal(study.view().note, 'Centre.');
  assert.deepEqual(study.view().sides.map(s => s.id), ['kings-indian']);
  study.openSide('kings-indian');
  assert.equal(study.view().note, 'Knight.');
  assert.equal(pieceAt(study, 'f6'), 'n');
  study.next();
  assert.equal(study.view().note, 'Bishop.');
  assert.equal(study.view().sideEnd, true);
  study.back();
  study.back();
  assert.equal(study.view().side, null);
  assert.equal(study.view().note, 'Centre.');
  study.last();
  assert.equal(study.view().note, 'Bishop out.');
  assert.equal(study.view().parts.find(p => p.id === 'moves').done, true);
  study.first();
  assert.equal(study.view().note, 'The moves.');
  study.goTo(null, 2);
  assert.equal(study.view().note, 'Black too.');
  assert.deepEqual(study.view().moveList.map(m => m.text), ['1.d4', 'd5', '2.Bf4']);
  assert.deepEqual(study.view().moveList.map(m => m.current), [false, true, false]);
});

test('the model game stops at a question and hides what comes next', () => {
  const { study } = open();
  study.openPart('game');
  assert.equal(study.view().note, 'Watch.');
  study.next();
  study.next();
  assert.equal(study.view().asking, true);
  assert.equal(study.view().canNext, false);
  assert.equal(study.view().note, 'Black waits.');
  assert.equal(study.view().moveList.length, 2);
  study.next();
  assert.equal(study.view().moveList.length, 2);
  choose(study, 'c1', 'f4');
  assert.equal(study.view().feedback.kind, 'right');
  assert.equal(study.view().feedback.text, 'Out before e3.');
  assert.equal(study.view().asking, false);
  assert.equal(study.view().moveList.length, 3);
  study.back();
  assert.equal(study.view().asking, false, 'an answered question is not asked again');
  study.next();
  study.next();
  assert.equal(study.view().part, 'game');
  study.next();
  assert.equal(study.view().part, 'test');
});

test('a tempting wrong move shows its reply, and can be tried again', () => {
  const { study, clock, log } = open();
  study.openPart('test');
  choose(study, 'e2', 'e3');
  assert.equal(study.view().feedback.kind, 'wrong');
  assert.equal(study.view().feedback.text, 'Shuts the bishop in.');
  assert.equal(pieceAt(study, 'e3'), 'P');
  assert.equal(study.view().canNext, false);
  assert.equal(study.view().canRetry, true);
  study.tap('d2');
  assert.equal(study.view().selected, null, 'the board waits for Try again');
  study.retry();
  choose(study, 'g2', 'g4');
  clock.run();
  assert.equal(pieceAt(study, 'g4'), 'b', 'the punishing reply was played');
  study.retry();
  assert.equal(pieceAt(study, 'g2'), 'P');
  choose(study, 'c1', 'f4');
  assert.equal(study.view().feedback.kind, 'right');
  assert.deepEqual(log.missed, [0], 'missed once, however many wrong tries');
});

test('another legal move gets the computer’s reply and is not called a mistake', async () => {
  let asked = null;
  let answer;
  const askReply = moves => new Promise((resolve) => { asked = moves; answer = resolve; });
  const { study, log } = open({ askReply });
  study.openPart('test');
  choose(study, 'g1', 'f3');
  assert.deepEqual(asked, ['d2d4', 'd7d5', 'g1f3']);
  assert.equal(study.view().feedback.kind, 'thinking');
  assert.equal(study.view().canRetry, true);
  answer('g8f6');
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(study.view().feedback.kind, 'other');
  assert.equal(pieceAt(study, 'f6'), 'n');
  // The studied move was not found first time, so the position comes back later.
  assert.deepEqual(log.missed, [0]);
});

test('in the model game a wrong try is not saved for Review', () => {
  const { study, log } = open();
  study.openPart('game');
  study.next();
  study.next();
  choose(study, 'e2', 'e3');
  assert.deepEqual(log.missed, []);
});

test('a reply that arrives late, or never, changes nothing', async () => {
  const waiting = [];
  const askReply = () => new Promise((resolve, reject) => waiting.push({ resolve, reject }));
  const { study } = open({ askReply });
  study.openPart('test');
  choose(study, 'g1', 'f3');
  study.retry();
  waiting[0].resolve('g8f6');
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(pieceAt(study, 'f6'), null);
  assert.equal(study.view().feedback, null);
  choose(study, 'g1', 'f3');
  waiting[1].reject(new Error('no worker'));
  await new Promise(resolve => setTimeout(resolve));
  assert.equal(study.view().feedback.kind, 'other');
  choose(study, 'b1', 'c3');
  study.destroy();
  study.tap('d2');
});

test('showing the answer counts as missed', () => {
  const { study, log } = open();
  study.openPart('test');
  study.showAnswer();
  assert.equal(study.view().feedback.kind, 'shown');
  assert.equal(pieceAt(study, 'f4'), 'B');
  assert.deepEqual(log.missed, [0]);
});

test('the answer can be shown while a tried move is still on the board', () => {
  const { study, clock } = open();
  study.openPart('test');
  choose(study, 'g2', 'g4');
  assert.equal(study.view().canShow, true);
  study.showAnswer();
  clock.run();
  assert.equal(study.view().feedback.kind, 'shown');
  assert.equal(pieceAt(study, 'f4'), 'B');
  assert.equal(pieceAt(study, 'g2'), 'P', 'the tried move is taken back');
  assert.equal(study.view().canRetry, false);
});

test('dragging works like tapping', () => {
  const { study } = open();
  study.openPart('test');
  assert.equal(study.movable('c1'), true);
  assert.equal(study.movable('c8'), false);
  study.select('c1');
  assert.ok(study.view().targets.some(t => t.square === squareIndex('f4')));
  study.drop('c1', null);
  assert.equal(study.view().selected, squareIndex('c1'));
  study.drop('c1', 'f4');
  assert.equal(study.view().feedback.kind, 'right');
});

test('finished only when all four parts are done, and only once', () => {
  const { study, log } = open();
  study.next();
  study.next();
  study.last();
  study.openPart('test');
  choose(study, 'c1', 'f4');
  assert.equal(log.done, 0);
  study.openPart('game');
  study.next();
  study.next();
  choose(study, 'c1', 'f4');
  study.next();
  assert.equal(log.done, 1);
  study.back();
  study.next();
  assert.equal(log.done, 1);
  assert.ok(study.view().parts.every(p => p.done));
});

test('it reopens where it was left', () => {
  const first = open();
  first.study.openPart('game');
  first.study.next();
  first.study.next();
  const again = open({ place: JSON.parse(JSON.stringify(first.log.place)) });
  assert.equal(toFen(again.study.view().position), toFen(first.study.view().position));
  assert.equal(again.study.view().part, 'game');
  assert.equal(again.study.view().asking, true);
  const inSide = open();
  inSide.study.openPart('moves');
  inSide.study.next();
  inSide.study.openSide('kings-indian');
  assert.equal(open({ place: inSide.log.place }).study.view().note, 'Knight.');
});

test('a saved place that no longer fits is ignored', () => {
  for (const place of [null, 7, 'x', {}, { part: 'nowhere' },
    { part: 'moves', side: 'gone', ply: 40 }, { part: 'game', gamePly: 99, gameFar: -3 },
    { part: 'test', test: 12, answered: 'all', missed: [50, 'a'] },
    { part: 'ideas', idea: 1.5, seen: 3 }, { part: 'game', gamePly: 4, gameFar: 1 }]) {
    const { study } = open({ place });
    const view = study.view();
    assert.ok(view.position && typeof view.note === 'string', JSON.stringify(place));
    study.next();
    study.back();
  }
});

test('the place is kept with the rest of the progress', () => {
  const data = new Map();
  const store = createStore({
    getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k),
  });
  const progress = createProgress(store);
  assert.equal(progress.place('london-system'), null);
  progress.markDone('board');
  progress.miss('london-system', 2);
  progress.savePlace('london-system', { part: 'test', test: 2 });
  assert.deepEqual(createProgress(store).place('london-system'), { part: 'test', test: 2 });
  assert.equal(createProgress(store).isDone('board'), true);
  progress.markDone('rook');
  assert.deepEqual(progress.place('london-system'), { part: 'test', test: 2 });
  assert.equal(progress.place('__proto__'), null);
  progress.reset();
  assert.equal(progress.place('london-system'), null);
  data.set([...data.keys()][0], JSON.stringify({ done: [], review: [], places: [1, 2] }));
  assert.equal(createProgress(store).place('0'), null);
});
