// The library page: every topic in order, with ticks, filters and review.
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import sections from '../../../content/learn/index.js';
import text from '../../../content/learn-ui.js';
import { topics, findTopic, studies } from '../../learn/catalog.js';
import { filterTopics, startTarget } from './library-model.js';
import { fill } from '../../shared/fill.js';

export function libraryScreen(root, context, section) {
  const { go, progress } = context;
  const words = text.library;
  const written = topics().filter(topic => topic.file).map(topic => topic.id);
  const filter = { level: '', search: '' };
  let dialog = null;
  let gone = false;

  const open = id => go(`learn/${id}`);
  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);

  const top = el('div', { class: 'learn-top' });
  const list = el('div', { class: 'learn-list' });

  function topicRow(topic) {
    const done = progress.isDone(topic.id);
    const body = [
      el('span', { class: 'topic-number' }, String(topic.number)),
      el('span', { class: 'topic-title' }, topic.title),
      el('span', { class: 'topic-level' }, text.levels[topic.level]),
      topic.file
        ? el('span', { class: 'topic-tick' },
          done && el('span', { 'aria-hidden': 'true' }, '✓'),
          done && el('span', { class: 'read-aloud' }, words.done))
        : el('span', { class: 'topic-soon' }, words.soon),
    ];
    return el('li', {}, topic.file
      ? el('button', { type: 'button', class: 'topic', onclick: () => open(topic.id) }, body)
      : el('div', { class: 'topic waiting' }, body));
  }

  function studyRow(study) {
    const done = progress.isDone(study.id);
    return el('li', {}, el('button', {
      type: 'button', class: 'topic study-entry', onclick: () => open(study.id),
    }, [
      el('span', { class: 'study-badge', 'aria-hidden': 'true' }, '★'),
      el('span', { class: 'topic-title' }, study.title),
      el('span', { class: 'topic-level' }, `${text.study.label} · ${text.levels[study.level]}`),
      el('span', { class: 'topic-tick' },
        done && el('span', { 'aria-hidden': 'true' }, '✓'),
        done && el('span', { class: 'read-aloud' }, words.done)),
    ]));
  }

  const seeAlso = ids => el('p', { class: 'see-also' }, words.seeAlso, ids.map(id =>
    button(findTopic(id).title, () => open(id), 'small')));

  function drawList() {
    const shown = filterTopics(sections, filter, studies());
    list.replaceChildren(...(shown.length
      ? shown.map(item => el('section', { id: `section-${item.id}`, class: 'learn-section' },
        el('h2', {}, item.title),
        item.studies.length > 0 && el('ul', { class: 'topics' }, item.studies.map(studyRow)),
        el('ol', { class: 'topics' }, item.topics.map(topicRow)),
        item.seeAlso && seeAlso(item.seeAlso)))
      : [el('p', { class: 'learn-none' }, words.none)]));
  }

  function drawTop() {
    const target = startTarget(progress, written);
    const topic = target && findTopic(target.id);
    const due = progress.due(Infinity).length;
    const done = written.filter(id => progress.isDone(id)).length;
    top.replaceChildren(...[
      topic && el('div', { class: 'panel learn-start' },
        button(words[target.label], () => open(topic.id), 'main'),
        el('span', {}, fill(words.next, topic))),
      el('p', { class: 'learn-count' }, fill(words.progress, { done, ready: written.length })),
      due > 0 && el('div', { class: 'panel learn-review' },
        el('h2', {}, words.review),
        el('p', {}, due === 1 ? words.dueOne : fill(words.due, { count: due })),
        button(words.startReview, () => go('learn/review'), 'gold')),
    ].filter(Boolean));
  }

  async function askReset() {
    const { askReset: ask } = text;
    dialog?.close();
    dialog = showDialog({
      title: ask.title,
      message: ask.message,
      buttons: [{ label: ask.yes, value: true, primary: true }, { label: ask.no, value: false }],
      dismissValue: false,
    });
    if (await dialog.result) {
      progress.reset();
      drawTop();
      drawList();
    }
  }

  const level = el('select', {
    onchange: event => { filter.level = event.target.value; drawList(); },
  }, el('option', { value: '' }, words.allLevels),
  Object.entries(text.levels).map(([value, name]) => el('option', { value }, name)));
  const search = el('input', {
    type: 'search',
    placeholder: words.searchHint,
    oninput: event => { filter.search = event.target.value; drawList(); },
  });

  drawTop();
  drawList();
  root.append(el('div', { class: 'learn' },
    button(words.back, () => go('home'), 'back'),
    el('h1', {}, words.title),
    el('p', { class: 'learn-intro' }, words.intro),
    top,
    el('div', { class: 'learn-filters' },
      el('label', {}, el('span', {}, words.level), level),
      el('label', {}, el('span', {}, words.search), search)),
    list,
    el('p', { class: 'learn-saved' }, words.saved),
    button(words.reset, askReset, 'reset')));

  // After the router has moved to the top, show the section the address names.
  if (section) {
    setTimeout(() => {
      if (!gone) document.getElementById(`section-${section}`)?.scrollIntoView();
    });
  }

  return () => {
    gone = true;
    dialog?.close();
  };
}
