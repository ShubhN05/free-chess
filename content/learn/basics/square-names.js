const EMPTY = '8/8/8/8/8/8/8/8 w - -';

export default {
  id: 'square-names',
  watch: [
    {
      fen: EMPTY,
      say: 'The lines of squares running from one player to the other are files. Each has a letter, a to h. This is the a-file.',
      marks: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'],
    },
    {
      fen: EMPTY,
      say: 'The lines running across are ranks, numbered 1 to 8 from White’s side. This is rank 1.',
      marks: ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1'],
    },
    {
      fen: EMPTY,
      say: 'A square’s name is its file letter, then its rank number. This is e4.',
      marks: ['e4'],
    },
    {
      fen: EMPTY,
      say: 'To find e4, go to the e-file and count up to rank 4.',
      marks: ['e4'],
      arrows: [['e1', 'e4'], ['a4', 'e4']],
    },
    {
      fen: EMPTY,
      say: 'Here are c6 and f3. A square keeps its name even when the board is turned round.',
      marks: ['c6', 'f3'],
    },
  ],
  tries: [
    { goal: 'tap', fen: EMPTY, say: 'Tap the square d4.', squares: ['d4'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap b7 and g2.', squares: ['b7', 'g2'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap a8, h1 and e5.', squares: ['a8', 'h1', 'e5'] },
  ],
  checks: [
    {
      question: 'What is a file?',
      choices: [
        'A line of squares from one player to the other',
        'A line of squares across the board',
        'A slanting line of squares',
      ],
      answer: 0,
      explain: 'Files have letters. Ranks, which go across, have numbers.',
    },
    {
      question: 'In the square name g5, what does the 5 tell you?',
      choices: ['The rank', 'The file', 'The number of pieces'],
      answer: 0,
      explain: 'g is the file and 5 is the rank.',
    },
  ],
};
