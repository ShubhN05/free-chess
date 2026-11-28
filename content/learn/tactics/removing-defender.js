const START = '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w - -';

export default {
  id: 'removing-defender',
  watch: [
    {
      fen: START,
      say: 'The rook attacks the black bishop, but the knight guards it. Remove the guard first.',
      arrows: [['f6', 'd5']],
    },
    {
      fen: START, line: ['g5f6', 'g7f6'],
      say: 'White swaps the bishop for the knight. Black takes back with a pawn.',
    },
    {
      fen: '6k1/5p1p/5p2/3b4/8/8/5PPP/3R2K1 w - -', line: ['d1d5'],
      say: 'Now nothing guards the bishop, and the rook collects it.',
    },
    {
      fen: START,
      say: 'Look for a target you cannot take yet. Then ask which piece is doing the guarding.',
      marks: ['d5', 'f6'],
    },
  ],
  tries: [
    {
      goal: 'tap', fen: '6k1/4nppp/8/3b4/8/8/5PPP/3R2K1 w - -', squares: ['e7'],
      say: 'Your rook attacks the bishop. Tap the black piece that guards it.',
      wrong: 'Which black piece could take back on d5?',
    },
    {
      goal: 'line', fen: START, side: 'w', line: ['g5f6', 'g7f6', 'd1d5'],
      say: 'Remove the guard, then win the piece it was guarding.',
      wrong: 'Taking at once loses the rook. Deal with the knight first.',
    },
  ],
  checks: [
    {
      question: 'What does “removing the defender” mean?',
      choices: ['Capturing or driving away the piece that guards your target', 'Taking your own piece off', 'Exchanging queens'],
      answer: 0,
      explain: 'Once the guard is gone, the target can be taken.',
    },
    {
      question: 'Why not take the guarded bishop with the rook at once?',
      choices: ['You would lose a rook for a bishop', 'Rooks cannot take bishops', 'It is against the rules'],
      answer: 0,
      explain: 'A rook is worth more than a bishop.',
      fen: START,
    },
  ],
};
