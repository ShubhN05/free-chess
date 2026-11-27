const EMPTY = '8/8/8/8/8/8/8/8 w - -';

export default {
  id: 'setup',
  watch: [
    { fen: '8/8/8/8/8/8/8/R6R w - -', say: 'Rooks start in the corners.', marks: ['a1', 'h1'] },
    { fen: '8/8/8/8/8/8/8/RN4NR w - -', say: 'Knights stand next to the rooks.', marks: ['b1', 'g1'] },
    { fen: '8/8/8/8/8/8/8/RNB2BNR w - -', say: 'Then come the bishops.', marks: ['c1', 'f1'] },
    {
      fen: '8/8/8/8/8/8/8/RNBQ1BNR w - -',
      say: 'The queen goes on her own colour: the white queen on the light square d1.',
      marks: ['d1'],
    },
    { fen: '8/8/8/8/8/8/8/RNBQKBNR w - -', say: 'The king takes the last square, e1.', marks: ['e1'] },
    { fen: '8/8/8/8/8/8/PPPPPPPP/RNBQKBNR w - -', say: 'Eight pawns fill the second rank.' },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Black sets up the same way, facing White. The black queen goes on the dark square d8.',
      marks: ['d8'],
    },
  ],
  tries: [
    { goal: 'tap', fen: EMPTY, say: 'Tap the two squares where White’s knights start.', squares: ['b1', 'g1'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap the square where the white queen starts.', squares: ['d1'] },
    { goal: 'tap', fen: EMPTY, say: 'Tap the square where the black king starts.', squares: ['e8'] },
  ],
  checks: [
    {
      question: 'Where does the white queen start?',
      choices: ['d1', 'e1', 'c1'],
      answer: 0,
      explain: 'The queen starts on her own colour. d1 is a light square.',
    },
    {
      question: 'Which pieces start in the corners?',
      choices: ['Rooks', 'Knights', 'Bishops'],
      answer: 0,
      explain: 'The four rooks start in the four corners.',
    },
    {
      question: 'How many pawns does each side start with?',
      choices: ['8', '6', '10'],
      answer: 0,
      explain: 'One pawn stands in front of each of the other eight pieces.',
    },
  ],
};
