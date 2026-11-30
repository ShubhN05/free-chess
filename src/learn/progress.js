// Which topics are finished, which missed questions are waiting to come back, and
// where each full study was left.
const DAY = 864e5;
const WAITS = [1, 3, 7]; // days before a missed question is asked again

const empty = () => ({ done: [], review: [], places: {} });

const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value);

const goodEntry = entry => typeof entry?.topic === 'string'
  && Number.isInteger(entry.check) && entry.check >= 0
  && Number.isFinite(entry.due)
  && Number.isInteger(entry.step) && entry.step >= 0 && entry.step < WAITS.length;

// Saved data may be old or edited, so only the parts that make sense are kept.
function clean(data) {
  return {
    done: Array.isArray(data?.done) ? data.done.filter(id => typeof id === 'string') : [],
    review: Array.isArray(data?.review) ? data.review.filter(goodEntry) : [],
    places: isRecord(data?.places) ? data.places : {},
  };
}

export function createProgress(store, now = () => Date.now()) {
  let memory = empty();
  let unsaved = false; // saving failed, so what is in memory is the truth

  // Read afresh each time: the site may be open twice.
  function read() {
    const saved = unsaved ? null : store.loadLearn();
    if (saved !== null) memory = clean(saved);
    return memory;
  }

  function write(data) {
    memory = data;
    unsaved = !store.saveLearn(data);
  }

  const same = (topic, check) => entry => entry.topic === topic && entry.check === check;

  // Changes one waiting question; `change` returns the new entry, or null to drop it.
  function revise(topic, check, change) {
    const data = read();
    const found = data.review.find(same(topic, check)) ?? null;
    const next = change(found);
    const others = data.review.filter(entry => entry !== found);
    write({ ...data, review: next ? [...others, next] : others });
  }

  const fresh = (topic, check) => ({ topic, check, step: 0, due: now() + WAITS[0] * DAY });

  return {
    isDone: id => read().done.includes(id),
    started: () => read().done.length > 0,
    continueTopic(ids) {
      const { done } = read();
      return ids.find(id => !done.includes(id)) ?? null;
    },
    markDone(id) {
      const data = read();
      if (!data.done.includes(id)) write({ ...data, done: [...data.done, id] });
    },
    miss(topic, check) {
      revise(topic, check, () => fresh(topic, check));
    },
    // The questions whose day has come, oldest first.
    due(limit = 10) {
      const time = now();
      return read().review
        .filter(entry => entry.due <= time)
        .sort((a, b) => a.due - b.due)
        .slice(0, limit)
        .map(entry => ({ topicId: entry.topic, check: entry.check }));
    },
    answer(topic, check, correct) {
      revise(topic, check, found => {
        if (!found) return null;
        if (!correct) return fresh(topic, check);
        const step = found.step + 1;
        return step < WAITS.length ? { ...found, step, due: now() + WAITS[step] * DAY } : null;
      });
    },
    forget(topic, check) {
      revise(topic, check, () => null);
    },
    // What a study last saved; the study itself checks that it still fits.
    place(id) {
      const { places } = read();
      return Object.hasOwn(places, id) ? places[id] : null;
    },
    savePlace(id, place) {
      const data = read();
      write({ ...data, places: { ...data.places, [id]: place } });
    },
    reset() {
      write(empty());
    },
  };
}
