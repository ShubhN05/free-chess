// Finding topics in the library and loading their lessons.
import sections from '../../content/learn/index.js';
import { validateLesson } from './validate.js';
import { validateStudy } from './study-check.js';
import { studyChecks } from './study-review.js';
import studyList from '../../content/learn/studies/index.js';

const INDEX = new URL('../../content/learn/index.js', import.meta.url);
const STUDIES = new URL('../../content/learn/studies/index.js', import.meta.url);
const studiesById = new Map(studyList.map(study => [study.id, study]));

export const studies = () => studyList.slice();

export const findStudy = id => studiesById.get(id) ?? null;

// The content of a full study, or null if there is none or it is broken. Never throws.
export async function loadStudy(id, importer = path => import(path)) {
  const listed = findStudy(id);
  if (!listed) return null;
  try {
    const study = (await importer(new URL(listed.file, STUDIES).href)).default;
    return study?.id === id && validateStudy(study).length === 0 ? study : null;
  } catch {
    return null;
  }
}

const list = sections.flatMap(section =>
  section.topics.map(topic => ({ ...topic, section: section.id })));
const byId = new Map(list.map(topic => [topic.id, topic]));

export const topics = () => list.slice();

export const findTopic = id => byId.get(id) ?? null;

// The next topic that has a lesson, or null.
export function nextTopic(id) {
  const topic = findTopic(id);
  if (!topic) return null;
  return list.slice(list.indexOf(topic) + 1).find(next => next.file) ?? null;
}

// The lesson of a topic, or null if there is none or it is broken. Never throws.
export async function loadLesson(id, importer = path => import(path)) {
  // For Review, a study's test positions are its questions.
  if (findStudy(id)) {
    const study = await loadStudy(id, importer);
    return study && { id, checks: studyChecks(study) };
  }
  const topic = findTopic(id);
  if (!topic?.file) return null;
  try {
    const lesson = (await importer(new URL(topic.file, INDEX).href)).default;
    return lesson?.id === id && validateLesson(lesson).length === 0 ? lesson : null;
  } catch {
    return null;
  }
}
