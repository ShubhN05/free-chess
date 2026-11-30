import test from 'node:test';
import assert from 'node:assert/strict';
import sections from '../../content/learn/index.js';
import { findTopic } from '../../src/learn/catalog.js';
import { createProgress } from '../../src/learn/progress.js';
import { createStore } from '../../src/shared/storage.js';
import { routeName, routeParam } from '../../src/shared/router.js';
import { filterTopics, startTarget, learnPage } from '../../src/screens/learn/library-model.js';
import home from '../../content/home.js';

test('learn addresses', () => {
  for (const [hash, param] of [['#/learn', null], ['#/learn/rook', 'rook'], ['#/learn/en-passant', 'en-passant']]) {
    assert.deepEqual([routeName(hash), routeParam(hash)], ['learn', param], hash);
  }
  for (const hash of ['#/learn/', '#/learn/../x', '#/learn/a/b', '#/learn/Rook', '#/learnx', '#/game/x']) {
    assert.deepEqual([routeName(hash), routeParam(hash)], ['home', null], hash);
  }
});

test('which learn page an address opens', () => {
  const written = id => (id === 'rook' ? { id, file: './x.js' } : findTopic(id) && { id });
  assert.deepEqual(learnPage(null, sections, written), { page: 'library', section: null });
  assert.deepEqual(learnPage('rules', sections, written), { page: 'library', section: 'rules' });
  assert.deepEqual(learnPage('review', sections, written), { page: 'review' });
  assert.deepEqual(learnPage('rook', sections, written), { page: 'lesson', id: 'rook' });
  for (const unknown of ['xyz', 'fork', '__proto__']) {
    assert.deepEqual(learnPage(unknown, sections, written), { page: 'library', section: null }, unknown);
  }
});

const numbers = list => list.flatMap(s => s.topics.map(t => t.number));

test('filtering by level, words and number', () => {
  assert.equal(numbers(filterTopics(sections, { level: '', search: '' })).length, 78);
  const expert = filterTopics(sections, { level: 'expert', search: '' });
  assert.ok(expert.length >= 1 && expert.every(s => s.topics.every(t => t.level === 'expert')));
  assert.deepEqual(numbers(filterTopics(sections, { level: '', search: '  KNIGHT ' })),
    [10, 29, 57]);
  assert.deepEqual(numbers(filterTopics(sections, { level: '', search: '72' })), [72]);
  assert.deepEqual(filterTopics(sections, { level: 'expert', search: 'rook' }), []);
  assert.equal(sections[0].topics.length, 5); // the library itself is untouched
});

test('Start here, then Continue', () => {
  const data = new Map();
  const progress = createProgress(createStore({
    getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k),
  }));
  assert.deepEqual(startTarget(progress, ['board', 'names']), { id: 'board', label: 'start' });
  progress.markDone('board');
  assert.deepEqual(startTarget(progress, ['board', 'names']), { id: 'names', label: 'continue' });
  progress.markDone('names');
  assert.equal(startTarget(progress, ['board', 'names']), null);
  assert.equal(startTarget(progress, []), null);
});

test('the rankings section links to square names and piece values', () => {
  const rankings = sections.find(s => s.id === 'rankings');
  assert.deepEqual(rankings.seeAlso, ['square-names', 'piece-values']);
});

test('home cards lead to Learn', () => {
  const routes = Object.fromEntries(home.cards.map(card => [card.name, card.route]));
  assert.deepEqual([routes['Learn the moves'], routes.Rules, routes.Rankings],
    ['learn', 'learn/rules', 'learn/rankings']);
  for (const route of Object.values(routes).filter(Boolean)) {
    assert.notEqual(routeName('#/' + route), 'home', route);
  }
});

const STUDY = {
  id: 'london-system', title: 'London System', section: 'openings', level: 'intermediate',
};

test('a full study has its own address and its own line in its section', () => {
  const findStudy = id => (id === STUDY.id ? STUDY : null);
  assert.deepEqual(learnPage('london-system', sections, findTopic, findStudy), { page: 'study', id: 'london-system' });
  assert.deepEqual(learnPage('london-system', sections, findTopic), { page: 'library', section: null });

  const shown = filter => filterTopics(sections, filter, [STUDY]);
  const all = shown({});
  assert.deepEqual(all.filter(s => s.studies.length).map(s => s.id), ['openings']);
  assert.equal(numbers(all).length, 78);
  const found = shown({ search: ' london ' });
  assert.deepEqual(found.map(s => [s.id, s.studies.map(x => x.id), s.topics.length]), [['openings', ['london-system'], 0]]);
  assert.deepEqual(shown({ level: 'beginner', search: 'london' }), []);
  assert.equal(shown({ level: 'intermediate', search: '' }).find(s => s.id === 'openings').studies.length, 1);
});

test('a study has no number to be found by, and does not change Start to Continue', () => {
  assert.deepEqual(filterTopics(sections, { search: 'undefined' }, [STUDY]), []);
  const data = new Map();
  const progress = createProgress(createStore({
    getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k),
  }));
  progress.markDone(STUDY.id);
  assert.deepEqual(startTarget(progress, ['board', 'names']), { id: 'board', label: 'start' });
});
