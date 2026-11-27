// The path through a lesson: watch, try, check, done. No screen code.
import { createWatch, finalPosition } from './watch.js';
import { createPractice } from './practice.js';
import { createQuestion } from './question.js';
import { createDelay } from './delay.js';

const STAGES = ['watch', 'try', 'check', 'done'];
const PAUSE_MS = 2600; // time to read a line during "Play all"

// What a board looks like when a stage has nothing of its own to add.
const BLANK = {
  orientation: 'w', marks: [], arrows: [], stars: [], lastMove: null, selected: null, targets: [], pending: null,
  feedback: null, hint: null, wrong: 0, hintAllowed: false, shown: false, taskDone: false,
  choices: [], chosen: null, correct: null, explain: null,
};

export function createLessonController(lesson, {
  random = Math.random, schedule, onChange = () => {}, onMiss = () => {}, onDone = () => {},
  alreadyDone = false,
} = {}) {
  const parts = { watch: lesson.watch, try: lesson.tries, check: lesson.checks, done: [] };
  const passed = new Set(); // tasks that Next may leave
  const solved = new Set(); // tasks the learner did without "Show me"
  const answered = new Set();
  const missed = new Set();
  const pause = createDelay(schedule);
  let stage = 'watch';
  let index = 0;
  let watch = null;
  let practice = null;
  let question = null;
  let rest = null; // the board kept on screen when a stage has no position
  let playing = false;
  let finished = false;
  let destroyed = false;

  // The topic is complete when every task was done and every question answered.
  function complete() {
    if (finished || solved.size < parts.try.length || answered.size < parts.check.length) return;
    finished = true;
    onDone();
  }

  function practiceChanged() {
    if (practice.done()) passed.add(index);
    if (practice.solved()) solved.add(index);
    complete();
    onChange();
  }

  function leave() {
    pause.stop();
    watch?.destroy();
    practice?.destroy();
    watch = null;
    practice = null;
    question = null;
  }

  function settled() {
    if (!playing) return;
    if (index + 1 >= parts.watch.length) {
      playing = false;
      onChange();
    } else pause.later(PAUSE_MS, () => enter('watch', index + 1));
  }

  function enter(nextStage, nextIndex) {
    leave();
    stage = nextStage;
    index = nextIndex;
    const item = parts[stage][index];
    if (stage === 'watch') watch = createWatch(item, { schedule, onChange, onSettled: settled });
    if (stage === 'try') {
      practice = createPractice(item, { random, schedule, onChange: practiceChanged });
    }
    if (stage === 'check') question = createQuestion(item, random);
    // A question may bring its own board; otherwise the last watched one stays.
    if (stage === 'check' || stage === 'done') {
      rest = finalPosition(item?.fen ? item : lesson.watch.at(-1));
    }
    onChange();
    watch?.start();
  }

  // The first item of this stage, or of the next stage that has any.
  function open(target) {
    let at = STAGES.indexOf(target);
    while (STAGES[at] !== 'done' && parts[STAGES[at]].length === 0) at += 1;
    enter(STAGES[at], 0);
  }

  function canNext() {
    if (stage === 'watch') return true;
    if (stage === 'try') return passed.has(index);
    return stage === 'check' && answered.has(index);
  }

  const canBack = () => stage !== 'watch' || index > 0;

  // Everything the learner presses stops "Play all" and does nothing after leaving.
  const act = run => (...args) => {
    if (destroyed) return;
    run(...args);
  };

  const controller = {
    view() {
      const shared = {
        ...BLANK, stage, index, total: parts[stage].length, playing,
        canBack: canBack(), canNext: canNext(), ticked: finished || alreadyDone, task: null,
      };
      if (stage === 'watch') return { ...shared, ...watch.view(), say: parts.watch[index].say };
      if (stage === 'try') {
        const task = parts.try[index];
        return { ...shared, ...practice.view(), task, say: task.say };
      }
      if (stage === 'check') {
        const view = question.view();
        return { ...shared, ...view, position: rest, say: view.question };
      }
      return { ...shared, position: rest, say: '' };
    },

    next: act(() => {
      if (!canNext()) return;
      playing = false;
      if (index + 1 < parts[stage].length) enter(stage, index + 1);
      else open(STAGES[STAGES.indexOf(stage) + 1]);
    }),

    back: act(() => {
      if (!canBack()) return;
      playing = false;
      if (index > 0) return enter(stage, index - 1);
      const earlier = STAGES.slice(0, STAGES.indexOf(stage)).reverse()
        .find(name => parts[name].length > 0);
      enter(earlier, parts[earlier].length - 1);
    }),

    go: act(target => {
      if (!STAGES.includes(target)) return;
      playing = false;
      open(target);
    }),

    restart: act(() => {
      playing = false;
      if (stage === 'try') practice.restart();
      else if (stage !== 'check') open('watch');
    }),

    // Starts or stops walking through the watch steps.
    playAll: act(() => {
      if (stage !== 'watch') return;
      if (playing) {
        playing = false;
        pause.stop();
        onChange();
        return;
      }
      playing = true;
      enter('watch', index + 1 < parts.watch.length ? index : 0);
    }),

    movable: name => !destroyed && stage === 'try' && practice.movable(name),
    tap: act(name => practice?.tap(name)),
    select: act(name => practice?.select(name)),
    drop: act((from, to) => practice?.drop(from, to)),
    promote: act(letter => practice?.promote(letter)),
    hint: act(() => practice?.hint()),
    showMe: act(() => practice?.showMe()),

    move: act(uci => practice?.move(uci)),

    choose: act(shown => {
      if (stage !== 'check') return;
      const result = question.choose(shown);
      if (result === null) return;
      if (result) {
        answered.add(index);
        complete();
      } else if (!missed.has(index)) {
        missed.add(index);
        onMiss(index);
      }
      onChange();
    }),

    destroy() {
      pause.stop();
      watch?.destroy();
      practice?.destroy();
      destroyed = true;
    },
  };

  open('watch');
  return controller;
}
