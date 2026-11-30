import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import sections from '../../content/learn/index.js';
import { validateLesson } from '../../src/learn/validate.js';
import {
  topics, findTopic, nextTopic, loadLesson, studies,
} from '../../src/learn/catalog.js';

const LEVELS = ['beginner', 'improver', 'intermediate', 'advanced', 'expert'];
const good = {
  id: 'x',
  watch: [{ fen: '8/8/8/8/3R4/8/8/8 w - -', say: 'Straight lines.', move: 'd4d7' }],
  tries: [],
  checks: [{ question: 'Q?', choices: ['a', 'b'], answer: 1, explain: 'Because.' }],
};
const START = good.watch[0].fen;
const withTry = task => ({ ...good, tries: [task] });

test('the library lists 78 topics in order', () => {
  assert.equal(sections.length, 9);
  assert.deepEqual(topics().map(t => t.number), Array.from({ length: 78 }, (_, i) => i + 1));
  assert.equal(new Set(topics().map(t => t.id)).size, 78);
  for (const t of topics()) assert.ok(LEVELS.includes(t.level) && t.title, t.id);
});

test('every address means one thing only', () => {
  const names = [...sections.map(s => s.id), ...topics().map(t => t.id), 'review'];
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.match(name, /^[a-z0-9-]+$/);
});

test('topics can be found and followed', () => {
  assert.equal(findTopic(topics()[5].id).number, 6);
  assert.equal(findTopic('nope'), null);
  assert.equal(findTopic('__proto__'), null);
  const written = topics().filter(t => t.file);
  assert.equal(nextTopic('nope'), null);
  for (const [i, t] of written.entries()) assert.equal(nextTopic(t.id)?.id, written[i + 1]?.id);
});

test('a good lesson is accepted, bad ones are explained', () => {
  assert.deepEqual(validateLesson(good), []);
  for (const bad of [null, {}, { ...good, watch: [] }, { ...good, checks: [] },
    { ...good, watch: [{ fen: 'x', say: 's' }] },
    { ...good, watch: [{ ...good.watch[0], move: 'd4e5' }] },
    { ...good, watch: [{ ...good.watch[0], marks: ['z9'] }] },
    { ...good, watch: [{ ...good.watch[0], arrows: [['d4']] }] },
    { ...good, checks: [{ ...good.checks[0], answer: 2 }] },
    { ...good, checks: [{ ...good.checks[0], choices: ['a', 'a'] }] },
    { ...good, checks: [{ ...good.checks[0], fen: 'x' }] },
    withTry({ goal: 'fly', fen: START, say: 's' }),
    withTry({ goal: 'stars', fen: START, say: 's', piece: 'a1', stars: ['a8'] }),
    withTry({ goal: 'stars', fen: START, say: 's', piece: 'd4', stars: [] }),
    withTry({ goal: 'move', fen: START, say: 's', accept: ['d4e5'] }),
    withTry({ goal: 'mate', fen: START, say: 's', moves: 3 }),
    withTry({ goal: 'line', fen: START, say: 's', side: 'w', line: ['d4d7', 'd7d1'] }),
    withTry({ goal: 'tap', fen: START, say: 's', squares: [] }),
  ]) assert.ok(validateLesson(bad).length > 0, JSON.stringify(bad));
});

test('each kind of try is accepted', () => {
  for (const task of [
    { goal: 'stars', fen: START, say: 's', piece: 'd4', stars: ['d8'] },
    { goal: 'move', fen: START, say: 's', accept: ['d4d8'], hint: 'h', wrong: 'w' },
    { goal: 'mate', fen: START, say: 's', moves: 1 },
    { goal: 'line', fen: '4k3/8/8/8/8/8/4P3/4K3 w - -', say: 's', side: 'w', line: ['e2e4', 'e8e7'] },
    { goal: 'tap', fen: START, say: 's', squares: ['e4'] },
  ]) assert.deepEqual(validateLesson(withTry(task)), [], task.goal);
});

test('loading never throws', async () => {
  assert.equal(await loadLesson('nope'), null);
  assert.equal(await loadLesson(topics()[0].id, async () => { throw new SyntaxError('x'); }), null);
  assert.equal(await loadLesson(topics()[0].id, async () => ({ default: {} })), null);
});

test('every written lesson is valid and every file is listed', async () => {
  const index = new URL('../../content/learn/index.js', import.meta.url);
  const listed = new Set();
  for (const t of topics().filter(t => t.file)) {
    const url = new URL(t.file, index);
    listed.add(url.href);
    const lesson = (await import(url)).default;
    assert.deepEqual(validateLesson(lesson), [], t.id);
    assert.equal(lesson.id, t.id);
    assert.equal((await loadLesson(t.id))?.id, t.id);
  }
  const studyIndex = new URL('./studies/index.js', index);
  for (const study of studies()) listed.add(new URL(study.file, studyIndex).href);
  const folder = new URL('./', index);
  for (const file of readdirSync(folder, { recursive: true })) {
    const name = String(file).replaceAll('\\', '/');
    if (name.endsWith('.js') && !name.endsWith('index.js'))
      assert.ok(listed.has(new URL(name, folder).href), `${name} is not listed`);
  }
});
