const STEP = '8/4P1k1/8/8/8/8/8/4K3 w - -';
const FORK = '8/2q1P1k1/8/8/8/8/8/4K3 w - -';

export default {
  id: 'promotion',
  watch: [
    { fen: STEP, say: 'A pawn that reaches the last rank must turn into another piece at once.', move: 'e7e8q' },
    {
      fen: STEP,
      say: 'You choose a queen, rook, bishop or knight. It does not matter which of your pieces are still on the board.',
    },
    { fen: STEP, say: 'Players usually choose a queen, because it is the strongest piece.' },
    {
      fen: FORK,
      say: 'Sometimes a knight is better. Here it gives check and attacks the queen at the same time.',
      move: 'e7e8n',
    },
    {
      fen: '7k/4P3/6K1/8/8/8/8/8 w - -',
      say: 'A promotion can even give checkmate.',
      move: 'e7e8q',
    },
  ],
  tries: [
    {
      goal: 'move', fen: '8/P3k3/8/8/8/8/8/4K3 w - -', accept: ['a7a8q'],
      say: 'Push your pawn to the end and make a queen.',
      wrong: 'Push the pawn to the end and choose the queen.',
    },
    {
      goal: 'mate', fen: '7k/4P3/6K1/8/8/8/8/8 w - -', moves: 1,
      say: 'Promote with checkmate.',
      wrong: 'Not mate. Which new piece attacks along the top rank?',
    },
    {
      goal: 'move', fen: FORK, accept: ['e7e8n'],
      say: 'Win the black queen. Promote to the right piece.',
      wrong: 'Which new piece can attack the king and the queen at once?',
      hint: 'It moves in an L shape.',
    },
  ],
  checks: [
    {
      question: 'What can a pawn become?',
      choices: ['A queen, rook, bishop or knight', 'Only a queen', 'Any piece, even a king'],
      answer: 0,
      explain: 'Any of those four, but never a king, and it cannot stay a pawn.',
    },
    {
      question: 'Can you have two queens at once?',
      choices: ['Yes', 'No'],
      answer: 0,
      explain: 'You may promote to a queen even if you still have one.',
    },
  ],
};
