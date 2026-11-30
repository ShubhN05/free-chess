// Says what is wrong with a full study file. An empty list means it can be shown.
import { parseFen, applyMove, squareIndex, START_FEN } from '../engine/index.js';
import { findMove } from './moves.js';

const MOST_WORDS = 60; // a note longer than this is not read

const isText = value => typeof value === 'string' && value.trim() !== '';
const isNote = value => isText(value) && value.trim().split(/\s+/).length <= MOST_WORDS;
const isSquare = name => typeof name === 'string' && squareIndex(name) !== null;
const isFilled = value => Array.isArray(value) && value.length > 0;
const squaresOk = marks => marks === undefined || (Array.isArray(marks) && marks.every(isSquare));
const arrowsOk = arrows => arrows === undefined || (Array.isArray(arrows) && arrows.every(
  pair => Array.isArray(pair) && pair.length === 2 && pair.every(isSquare)));
const drawingOk = step => squaresOk(step.marks) && arrowsOk(step.arrows);

// The positions along a line of moves from the start (the start included), or null.
export function replay(moves, from = parseFen(START_FEN)) {
  if (!Array.isArray(moves)) return null;
  const positions = [from];
  for (const uci of moves) {
    const move = findMove(positions.at(-1), uci);
    if (!move) return null;
    positions.push(applyMove(positions.at(-1), move));
  }
  return positions;
}

// A choice the learner is asked to make: why the answer is right, and the moves
// that tempt, each with its reason and perhaps the reply that punishes it.
function choiceProblem(position, answer, { why, tempting }, least) {
  if (!findMove(position, answer)) return 'answer';
  if (!isNote(why)) return 'why';
  if (!Array.isArray(tempting) || tempting.length < least || tempting.length > 3) return 'tempting moves';
  const seen = new Set([answer]);
  for (const item of tempting) {
    const move = findMove(position, item?.move);
    if (!move || seen.has(item.move)) return `tempting move ${item?.move}`;
    seen.add(item.move);
    if (!isNote(item.why)) return `why for ${item.move}`;
    if (item.reply !== undefined && !findMove(applyMove(position, move), item.reply)) {
      return `reply to ${item.move}`;
    }
  }
  return null;
}

function checkIdeas(ideas, report) {
  if (!isFilled(ideas)) return report('no ideas');
  ideas.forEach((step, i) => {
    if (!isNote(step?.say) || !replay(step.line ?? []) || !drawingOk(step)) report(`idea ${i + 1}`);
  });
}

// Checks nodes { move, say } played from `from`; returns the positions or null.
function checkNodes(nodes, from, name, report) {
  const positions = [from];
  for (const [i, node] of nodes.entries()) {
    const move = findMove(positions.at(-1), node?.move);
    if (!move || !isNote(node.say) || !drawingOk(node)) {
      report(`${name} move ${i + 1}`);
      return null;
    }
    positions.push(applyMove(positions.at(-1), move));
  }
  return positions;
}

function checkMoves(moves, report) {
  if (!isNote(moves?.intro) || !isFilled(moves.main)) return report('moves need an intro and a main line');
  const main = checkNodes(moves.main, parseFen(START_FEN), 'main line', report);
  if (!main) return;
  if (!Array.isArray(moves.sides)) return report('side lines');
  const ids = new Set();
  for (const side of moves.sides) {
    const { id, title, at } = side ?? {};
    if (!isText(id) || ids.has(id) || !isText(title)) report(`side line ${id}: id or title`);
    ids.add(id);
    if (!Number.isInteger(at) || at < 0 || at >= main.length || !isFilled(side.moves)) {
      report(`side line ${id}: where it starts`);
      continue;
    }
    if (side.moves[0].move === moves.main[at]?.move) report(`side line ${id}: same as the main line`);
    checkNodes(side.moves, main[at], `side line ${id}`, report);
  }
}

function checkGame(game, report) {
  if (![game?.title, game?.event, game?.result].every(isText) || !isNote(game?.intro)) {
    return report('game: title, event, result and intro');
  }
  const positions = isFilled(game.moves) ? replay(game.moves) : null;
  if (!positions) return report('game moves');
  const within = key => /^\d+$/.test(key) && Number(key) < game.moves.length;
  for (const [key, note] of Object.entries(game.notes ?? {})) {
    if (!within(key) || !isNote(note)) report(`game note ${key}`);
  }
  for (const [key, ask] of Object.entries(game.asks ?? {})) {
    // The learner plays White, whose moves have even numbers from 0.
    if (!within(key) || Number(key) % 2 !== 0) {
      report(`game question ${key}`);
      continue;
    }
    const problem = choiceProblem(positions[Number(key)], game.moves[Number(key)], ask ?? {}, 0);
    if (problem) report(`game question ${key}: ${problem}`);
  }
}

function checkTests(tests, report) {
  if (!isFilled(tests)) return report('no tests');
  tests.forEach((item, i) => {
    const positions = replay(item?.line);
    if (!positions || !isNote(item.say)) return report(`test ${i + 1}`);
    // At least one tempting move, so that Review has something to choose between.
    const problem = choiceProblem(positions.at(-1), item.answer, item, 1);
    if (problem) report(`test ${i + 1}: ${problem}`);
  });
}

export function validateStudy(study) {
  if (!isText(study?.id)) return ['no id'];
  const errors = [];
  const report = problem => { errors.push(problem); };
  checkIdeas(study.ideas, report);
  checkMoves(study.moves, report);
  checkGame(study.game, report);
  checkTests(study.tests, report);
  return errors;
}
