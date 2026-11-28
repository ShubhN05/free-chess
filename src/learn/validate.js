// Says what is wrong with a lesson file. An empty list means it can be shown.
import { parseFen, applyMove, squareIndex } from '../engine/index.js';
import { findMove } from './moves.js';

const isText = value => typeof value === 'string' && value.trim() !== '';
const isSquare = name => squareIndex(name) !== null;
const isList = (value, test) => Array.isArray(value) && value.every(test);
const isFilled = (value, test) => isList(value, test) && value.length > 0;
const optional = (value, test) => value === undefined || test(value);

function positionOf(fen) {
  try { return parseFen(fen); } catch { return null; }
}

// Whether the moves can be played one after another.
function playable(position, moves) {
  let now = position;
  return moves.every(uci => {
    const move = findMove(now, uci);
    if (move) now = applyMove(now, move);
    return move !== null;
  });
}

const GOALS = {
  stars(task, position) {
    const piece = position.board[squareIndex(task.piece)];
    if (!piece || (piece === piece.toUpperCase()) !== (position.turn === 'w')) {
      return 'no piece of the side to move on `piece`';
    }
    return isFilled(task.stars, isSquare) ? null : 'stars';
  },
  move: (task, position) =>
    (isFilled(task.accept, uci => findMove(position, uci) !== null) ? null : 'accept'),
  mate: task => (task.moves === 1 || task.moves === 2 ? null : 'moves must be 1 or 2'),
  line(task, position) {
    if (task.side !== 'w' && task.side !== 'b') return 'side';
    return isFilled(task.line, isText) && playable(position, task.line) ? null : 'line';
  },
  tap: task => (isFilled(task.squares, isSquare) ? null : 'squares'),
};

function watchStep(step) {
  const position = positionOf(step?.fen);
  if (!position) return 'position';
  if (!isText(step.say)) return 'say';
  if (!optional(step.move, uci => findMove(position, uci) !== null)) return 'move';
  const isLine = line => step.move === undefined && isFilled(line, isText) && playable(position, line);
  if (!optional(step.line, isLine)) return 'line';
  if (!optional(step.marks, marks => isList(marks, isSquare))) return 'marks';
  const arrow = pair => Array.isArray(pair) && pair.length === 2 && pair.every(isSquare);
  return optional(step.arrows, arrows => isList(arrows, arrow)) ? null : 'arrows';
}

function tryTask(task) {
  const position = positionOf(task?.fen);
  if (!position) return 'position';
  if (!isText(task.say)) return 'say';
  if (![task.hint, task.wrong, task.wrongLater].every(line => optional(line, isText))) {
    return 'hint or wrong';
  }
  if (!Object.hasOwn(GOALS, task.goal)) return 'unknown goal';
  return GOALS[task.goal](task, position);
}

function question(item) {
  if (!isText(item?.question) || !isText(item.explain)) return 'question or explanation';
  const { choices, answer } = item;
  if (!isList(choices, isText) || choices.length < 2 || choices.length > 4) return '2 to 4 choices';
  if (new Set(choices).size !== choices.length) return 'two choices are the same';
  if (!Number.isInteger(answer) || answer < 0 || answer >= choices.length) return 'answer';
  return optional(item.fen, fen => positionOf(fen) !== null) ? null : 'position';
}

export function validateLesson(lesson) {
  if (!isText(lesson?.id)) return ['no id'];
  const { watch, tries, checks } = lesson;
  if (!Array.isArray(watch) || !Array.isArray(tries) || !Array.isArray(checks)) {
    return ['watch, tries and checks must be lists'];
  }
  const errors = [];
  if (watch.length < 1) errors.push('needs a watch step');
  if (checks.length < 1 || checks.length > 3) errors.push('needs 1 to 3 questions');
  const parts = [['watch', watch, watchStep], ['try', tries, tryTask], ['check', checks, question]];
  for (const [name, list, test] of parts) {
    list.forEach((item, i) => {
      const problem = test(item);
      if (problem) errors.push(`${name} ${i + 1}: ${problem}`);
    });
  }
  return errors;
}
