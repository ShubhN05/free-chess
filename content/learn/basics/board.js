const EMPTY = '8/8/8/8/8/8/8/8 w - -';

export default {
  id: 'board',
  watch: [
    { fen: EMPTY, say: 'A chessboard has 64 squares: 8 across and 8 up.' },
    { fen: EMPTY, say: 'The squares take turns: light, dark, light, dark.' },
    {
      fen: EMPTY,
      say: 'Each player needs a light square in the near right corner: h1 for White, a8 for Black.',
      marks: ['h1', 'a8'],
    },
    {
      fen: EMPTY,
      say: 'A slanting line of squares of one colour is called a diagonal.',
      arrows: [['a1', 'h8']],
    },
    {
      fen: EMPTY,
      say: 'These four squares are the centre. Many good moves aim at them.',
      marks: ['d4', 'e4', 'd5', 'e5'],
    },
  ],
  tries: [
    { goal: 'tap', fen: EMPTY, say: 'White sits at the bottom. Tap the corner square on White’s right.', squares: ['h1'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap all four centre squares.', squares: ['d4', 'e4', 'd5', 'e5'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap all four corners.', squares: ['a1', 'h1', 'a8', 'h8'] },
  ],
  checks: [
    {
      question: 'How many squares does a chessboard have?',
      choices: ['64', '32', '100'],
      answer: 0,
      explain: '8 rows of 8 squares make 64.',
    },
    {
      question: 'What colour is the square in each player’s near right corner?',
      choices: ['Light', 'Dark'],
      answer: 0,
      explain: 'Remember: light on the right.',
    },
  ],
};
