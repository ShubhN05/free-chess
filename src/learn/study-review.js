// A study's test positions as multiple-choice questions, for Review.
import { toSan, toFen } from '../engine/index.js';
import { findMove } from './moves.js';
import { replay } from './study-check.js';

export function studyChecks(study) {
  return study.tests.map((item) => {
    const position = replay(item.line).at(-1);
    const named = uci => toSan(position, findMove(position, uci));
    const side = position.turn === 'w' ? 'White' : 'Black';
    return {
      question: `${item.say} ${side} to move: which move?`,
      choices: [item.answer, ...item.tempting.map(other => other.move)].map(named),
      answer: 0,
      explain: item.why,
      fen: toFen(position),
    };
  });
}
