// What the library page shows. No screen code here.

// What an address under #/learn opens. Anything unknown opens the library.
export function learnPage(param, sections, findTopic, findStudy = () => null) {
  if (param === 'review') return { page: 'review' };
  if (sections.some(section => section.id === param)) return { page: 'library', section: param };
  if (findTopic(param)?.file) return { page: 'lesson', id: param };
  if (findStudy(param)) return { page: 'study', id: param };
  return { page: 'library', section: null };
}

// The sections, topics and full studies that match, without the empty sections.
export function filterTopics(sections, { level = '', search = '' } = {}, studies = []) {
  const words = search.trim().toLowerCase();
  const matches = topic => (!level || topic.level === level)
    // A full study has no number.
    && (!words || String(topic.number ?? '') === words || topic.title.toLowerCase().includes(words));
  return sections
    .map(section => ({
      ...section,
      topics: section.topics.filter(matches),
      studies: studies.filter(study => study.section === section.id && matches(study)),
    }))
    .filter(section => section.topics.length + section.studies.length > 0);
}

// The big button: the first lesson not yet finished. `written` lists ids in order.
export function startTarget(progress, written) {
  const id = progress.continueTopic(written);
  // Only finished topics make it "Continue": a full study is not one of them.
  return id ? { id, label: written.some(done => progress.isDone(done)) ? 'continue' : 'start' } : null;
}
