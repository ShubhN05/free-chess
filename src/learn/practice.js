// One practice task on the board: taps, drags, hints and "Show me". No screen code.
import { squareIndex, parseFen } from '../engine/index.js';
import { createTry } from './goals.js';
import { createDelay } from './delay.js';

const REPLY_MS = 600;
const SHOW_MS = 900;
const PROMOTIONS = ['Q', 'R', 'B', 'N'];

const ends = uci => ({ from: squareIndex(uci.slice(0, 2)), to: squareIndex(uci.slice(2, 4)) });

export function createPractice(task, { random, schedule, onChange = () => {} } = {}) {
  const attempt = createTry(task, { random });
  const delay = createDelay(schedule);
  const isTap = task.goal === 'tap';
  // The side that has to play sits at the bottom, for the whole task.
  const orientation = task.side ?? parseFen(task.fen).turn;
  let selected = null; // square name
  let pending = null; // a promotion waiting for a piece
  let feedback = null;
  let hint = null;
  let frame = null; // an earlier picture, while moves are being played out
  let last = null;
  let shown = false;
  let started = false; // a first move has been accepted
  let destroyed = false;

  const blocked = () => destroyed || delay.waiting() || attempt.done();

  const picture = (position, uci = null) => ({
    position,
    stars: task.goal === 'stars' ? attempt.remaining : [],
    found: isTap ? task.squares.filter(name => !attempt.remaining.includes(name)) : [],
    lastMove: uci ? ends(uci) : null,
  });

  function targetsOf(name) {
    return attempt.movesFrom(name).map(uci => uci.slice(2, 4));
  }

  function makeMove(uci) {
    const result = attempt.move(uci);
    selected = null;
    pending = null;
    hint = null;
    if (!result.ok) {
      const advice = (started && task.wrongLater) || task.wrong;
      const say = result.reason === 'not-it' ? advice ?? null : null;
      feedback = { kind: result.reason, guard: result.guard ?? null, say };
    } else {
      started = true;
      feedback = { kind: attempt.done() ? 'done' : 'right', guard: null, say: null };
      if (result.reply) {
        frame = picture(result.after, uci);
        delay.later(REPLY_MS, () => {
          frame = null;
          last = ends(result.reply);
          onChange();
        });
      } else last = ends(uci);
    }
    onChange();
  }

  // Moves from one square to another, asking for a piece if it is a promotion.
  function reach(from, to) {
    const choices = attempt.movesFrom(from).filter(uci => uci.slice(2, 4) === to);
    if (choices[0].length === 5) {
      const piece = attempt.position().board[squareIndex(from)];
      pending = { from, to, color: piece === piece.toUpperCase() ? 'w' : 'b' };
      selected = null;
      onChange();
    } else makeMove(from + to);
  }

  const movable = name => !blocked() && !pending && attempt.movesFrom(name).length > 0;

  function play(frames) {
    const [first, ...rest] = frames;
    frame = first;
    if (rest.length) delay.later(SHOW_MS, () => play(rest));
    else {
      last = first.lastMove;
      frame = null;
    }
    onChange();
  }

  return {
    done: () => attempt.done(),
    // Finished by the learner, not by "Show me".
    solved: () => attempt.done() && !shown,
    movable,

    view() {
      const now = frame ?? { ...picture(attempt.position()), lastMove: last };
      const { board } = now.position;
      const targets = selected === null ? [] : [...new Set(targetsOf(selected))].map(name => {
        const square = squareIndex(name);
        return { square, capture: board[square] !== null };
      });
      return {
        position: now.position,
        orientation,
        stars: now.stars.map(squareIndex),
        marks: now.found.map(squareIndex),
        arrows: [],
        lastMove: now.lastMove,
        selected: selected === null ? null : squareIndex(selected),
        targets,
        pending,
        feedback,
        hint,
        wrong: attempt.wrong,
        hintAllowed: attempt.wrong >= 2 && !attempt.done(),
        shown,
        taskDone: attempt.done(),
      };
    },

    tap(name) {
      if (blocked() || pending) return;
      if (isTap) {
        const result = attempt.tap(name);
        hint = null;
        let kind = result.reason;
        if (result.ok) kind = attempt.done() ? 'done' : 'right';
        feedback = { kind, guard: null, say: result.ok ? null : task.wrong ?? null };
        onChange();
      } else if (selected !== null && targetsOf(selected).includes(name)) {
        reach(selected, name);
      } else {
        selected = name !== selected && movable(name) ? name : null;
        onChange();
      }
    },

    // A whole move such as 'e2e4'.
    move(uci) {
      if (!blocked() && !isTap) makeMove(uci);
    },

    // Picking a piece up to drag it.
    select(name) {
      if (!movable(name)) return;
      selected = name;
      onChange();
    },

    drop(from, to) {
      if (!movable(from)) return;
      if (to !== null && targetsOf(from).includes(to)) reach(from, to);
      else {
        selected = from;
        onChange();
      }
    },

    promote(letter) {
      if (destroyed || !pending) return;
      const { from, to } = pending;
      pending = null;
      if (PROMOTIONS.includes(letter)) makeMove(from + to + letter.toLowerCase());
      else onChange();
    },

    hint() {
      if (blocked() || attempt.wrong < 2) return;
      const next = attempt.hint();
      if (!next) return;
      hint = Object.fromEntries(Object.entries(next).map(([k, name]) => [k, squareIndex(name)]));
      feedback = { kind: 'hint', guard: null, say: task.hint ?? null, squares: next };
      pending = null;
      selected = null;
      onChange();
    },

    showMe() {
      if (destroyed || attempt.done()) return;
      delay.stop();
      shown = true;
      selected = null;
      pending = null;
      hint = null;
      feedback = { kind: 'shown', guard: null, say: null };
      const frames = [];
      while (!attempt.done()) {
        const [next] = attempt.solve();
        if (next === undefined) break;
        if (isTap) {
          attempt.tap(next);
          frames.push(picture(attempt.position()));
          continue;
        }
        const result = attempt.move(next);
        if (!result.ok) break;
        frames.push(picture(result.after, next));
        if (result.reply) frames.push(picture(attempt.position(), result.reply));
      }
      if (frames.length) play(frames);
      else onChange();
    },

    restart() {
      if (destroyed) return;
      delay.stop();
      attempt.reset();
      selected = null;
      pending = null;
      feedback = null;
      hint = null;
      frame = null;
      last = null;
      shown = false;
      started = false;
      onChange();
    },

    destroy() {
      delay.stop();
      destroyed = true;
    },
  };
}
