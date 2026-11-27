// Finding topics in the library and loading their lessons.
import sections from '../../content/learn/index.js';
import { validateLesson } from './validate.js';

const INDEX = new URL('../../content/learn/index.js', import.meta.url);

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
  const topic = findTopic(id);
  if (!topic?.file) return null;
  try {
    const lesson = (await importer(new URL(topic.file, INDEX).href)).default;
    return lesson?.id === id && validateLesson(lesson).length === 0 ? lesson : null;
  } catch {
    return null;
  }
}
