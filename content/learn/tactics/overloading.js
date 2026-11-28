const ROOK = '3r2k1/5ppp/8/3n4/8/1B6/5PPP/4R1K1 w - -';

export default {
  id: 'overloading',
  watch: [
    {
      fen: ROOK,
      say: 'A piece is overloaded when it has two jobs and cannot do both.',
      arrows: [['d8', 'd5'], ['d8', 'e8']],
    },
    {
      fen: ROOK, line: ['b3d5'],
      say: 'The black rook guards the knight, and it also guards the back rank. White takes the knight.',
    },
    {
      fen: '3r2k1/5ppp/8/3B4/8/8/5PPP/4R1K1 b - -', line: ['d8d5', 'e1e8'],
      say: 'If the rook takes back, it leaves the back rank, and that is mate.',
    },
    {
      fen: ROOK,
      say: 'So Black must let the knight go. Count the jobs of every defender.',
      marks: ['d8'],
    },
  ],
  tries: [
    {
      goal: 'tap', fen: ROOK, squares: ['d8'],
      say: 'Tap the black piece that has two jobs to do.',
      wrong: 'Which black piece guards both the knight and the back rank?',
    },
    {
      goal: 'move', fen: '6k1/5ppp/5n2/3q4/8/8/3Q1PPP/4R1K1 w - -', accept: ['d2d5'],
      say: 'Black’s knight guards the queen and the square e8. Win the queen.',
      wrong: 'The knight cannot do both jobs. Which capture asks it to choose?',
    },
  ],
  checks: [
    {
      question: 'When is a defender overloaded?',
      choices: ['When it has more jobs than it can do', 'When it stands on its first square', 'When it is pinned to a pawn'],
      answer: 0,
      explain: 'Make it do one job, and the other is left undone.',
    },
    {
      question: 'How do you use an overloaded defender?',
      choices: ['Force it to do one job, then use the other weakness', 'Offer a draw', 'Move your king forward'],
      answer: 0,
      explain: 'A capture or a check usually makes it choose.',
    },
  ],
};
