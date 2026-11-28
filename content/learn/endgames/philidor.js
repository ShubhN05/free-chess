const START = '4k3/R7/8/3KP3/8/8/7r/8 b - -';
const PUSHED = '4k3/1R6/r3P3/3K4/8/8/8/8 b - -';

export default {
  id: 'philidor',
  watch: [
    {
      fen: START,
      say: 'The Philidor position shows how to draw with a rook against a rook and pawn. You are Black.',
    },
    {
      fen: START, line: ['h2h6'],
      say: 'Step one: your rook takes the sixth rank, your third, so the white king cannot advance.',
      marks: ['a6', 'b6', 'c6', 'd6', 'e6', 'f6', 'g6', 'h6'],
    },
    {
      fen: '4k3/R7/7r/3KP3/8/8/8/8 w - -', line: ['a7b7', 'h6a6'],
      say: 'Wait there. Move along the rank and let White try things.',
    },
    {
      fen: '4k3/1R6/r7/3KP3/8/8/8/8 w - -', line: ['e5e6', 'a6a1'],
      say: 'Step two: once the pawn moves up, the rook goes to the far end.',
    },
    {
      fen: '4k3/1R6/4P3/3K4/8/8/8/r7 w - -', line: ['d5d6', 'a1d1'],
      say: 'Now check from behind. The pawn no longer shelters the white king: a draw.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: START, accept: ['h2h6'],
      say: 'You are Black. Set up the defence: bring your rook to the sixth rank.',
      wrong: 'Other moves may also hold, but this defence starts on the sixth rank.',
    },
    {
      goal: 'move', fen: PUSHED, accept: ['a6a1', 'a6a2', 'a6a3', 'a6a4'],
      say: 'The pawn has advanced. Move your rook far back, ready to give checks.',
      wrong: 'Go further down the file, to the fourth rank or below, so you can check from behind.',
    },
  ],
  checks: [
    {
      question: 'Where does the defending rook wait at first?',
      choices: ['On the rank the enemy king wants to reach', 'In the corner', 'Next to its own king'],
      answer: 0,
      explain: 'That keeps the white king behind its pawn.',
    },
    {
      question: 'When does the rook leave that rank?',
      choices: ['When the pawn steps onto it', 'At once', 'Never'],
      answer: 0,
      explain: 'Then the king has lost its shelter, and checks from behind work.',
    },
  ],
};
