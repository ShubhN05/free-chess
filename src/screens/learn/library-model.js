// What the library page shows. No screen code here.

// What an address under #/learn opens. Anything unknown opens the library.
export function learnPage(param, sections, findTopic) {
  if (param === 'review') return { page: 'review' };
  if (sections.some(section => section.id === param)) return { page: 'library', section: param };
  if (findTopic(param)?.file) return { page: 'lesson', id: param };
  return { page: 'library', section: null };
}

// The sections and topics that match, without the empty sections.
export function filterTopics(sections, { level = '', search = '' } = {}) {
  const words = search.trim().toLowerCase();
  const matches = topic => (!level || topic.level === level)
    && (!words || String(topic.number) === words || topic.title.toLowerCase().includes(words));
  return sections
    .map(section => ({ ...section, topics: section.topics.filter(matches) }))
    .filter(section => section.topics.length > 0);
}

// The big button: the first lesson not yet finished. `written` lists ids in order.
export function startTarget(progress, written) {
  const id = progress.continueTopic(written);
  return id ? { id, label: progress.started() ? 'continue' : 'start' } : null;
}
