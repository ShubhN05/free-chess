// The sentence under the board after a try. No screen code here.
import { fill } from '../../shared/fill.js';
import play from '../../../content/play.js';
import text from '../../../content/learn-ui.js';

// The hint in words, so that it does not depend on seeing the marked squares.
function hintWords({ from, to, square }) {
  const words = text.lesson.feedback;
  return square ? fill(words.hintTap, { square }) : fill(words.hintMove, { from, to });
}

export function feedbackText(feedback, task) {
  if (!feedback) return '';
  const words = text.lesson.feedback;
  const { kind, guard, say, squares } = feedback;
  if (kind === 'hint') return [say, hintWords(squares)].filter(Boolean).join(' ');
  if (say) return say;
  if (kind === 'guarded') {
    return fill(words.guarded, { piece: play.board.pieces[guard.toUpperCase()] });
  }
  if (task.goal === 'tap') {
    if (kind === 'right') return words.tapRight;
    if (kind === 'not-it') return words.tapWrong;
  }
  return words[kind];
}
