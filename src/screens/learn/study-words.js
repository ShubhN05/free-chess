// The sentences of a full study that depend on what is happening. No screen code.
import { fill } from '../../shared/fill.js';
import text from '../../../content/learn-ui.js';

// "5.Nd2" or "5…e6": the move just played, named with its number.
export function moveHeading({ moveList }) {
  const at = moveList.findIndex(item => item.current);
  if (at < 0) return '';
  const { text: move } = moveList[at];
  return at % 2 === 0 ? move : `${Math.floor(at / 2) + 1}…${move}`;
}

export function studyPrompt({ asking, part, feedback }) {
  if (!asking || feedback) return '';
  return text.study.prompts[part];
}

export function studyFeedback({ feedback, part }) {
  if (!feedback) return '';
  const words = text.study.feedback;
  const { kind, reply } = feedback;
  const reason = feedback.text;
  if (kind === 'right') return `${part === 'game' ? words.rightGame : words.right} ${reason}`;
  if (kind === 'shown') return `${words.shown} ${reason}`;
  if (kind === 'thinking') return words.thinking;
  if (kind === 'wrong') {
    return [`${words.wrong} ${reason}`, reply && fill(words.reply, { reply })].filter(Boolean).join(' ');
  }
  // A move the study says nothing about is never called a mistake.
  return [words.other, reply && fill(words.otherReply, { reply }), words.unjudged]
    .filter(Boolean).join(' ');
}
