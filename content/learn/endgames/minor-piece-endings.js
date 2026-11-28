const CORNER = '8/5k2/8/5B1P/6K1/8/8/8 b - -';
const KNIGHT = '8/8/8/8/8/k7/4N1p1/4K3 w - -';

export default {
  id: 'minor-piece-endings',
  watch: [
    {
      fen: '8/4k3/8/3PP3/4K3/8/2B5/5b2 w - -',
      say: 'Bishops on the same colour can fight each other, so an extra pawn is often enough to win.',
    },
    {
      fen: '8/2b5/4k3/8/3PP3/2K5/4B3/8 b - -',
      say: 'Bishops on opposite colours are often drawn, even with two extra pawns.',
      marks: ['c7', 'e2'],
    },
    {
      fen: CORNER,
      say: 'The wrong bishop: White’s bishop cannot control h8, the square where this edge pawn queens.',
      marks: ['h8'],
    },
    {
      fen: CORNER, line: ['f7g7', 'g4g5', 'g7h8'],
      say: 'Once the black king sits in that corner, White cannot chase it out.',
    },
    {
      fen: KNIGHT, line: ['e2g1'],
      say: 'Knights are slow over long distances, but one well-placed square can stop a pawn.',
    },
    {
      fen: '8/4k3/2b5/8/3N4/8/8/4K3 w - -',
      say: 'A bishop usually likes open boards with pawns on both sides. A knight usually likes closed ones.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: CORNER, accept: ['f7g7', 'f7f8', 'f7g8'],
      say: 'You are Black. Head for the safe corner and hold the draw.',
      wrong: 'Stay close to h8. Moving away lets the pawn through.',
    },
    {
      goal: 'move', fen: KNIGHT, accept: ['e2g1', 'e1d1', 'e1d2', 'e1f2'],
      say: 'White to move and draw. Make sure the black pawn cannot become a free queen.',
      wrong: 'That lets the pawn queen. Make sure something still controls g1.',
    },
  ],
  checks: [
    {
      question: 'Which ending is most often drawn despite an extra pawn?',
      choices: ['Bishops on opposite colours', 'Bishops on the same colour', 'Queen against pawn on the second rank'],
      answer: 0,
      explain: 'The defending bishop guards squares the other can never attack.',
    },
    {
      question: 'What is a “wrong” bishop?',
      choices: [
        'One that cannot control the corner where an edge pawn queens',
        'One that has been moved too often',
        'One that stands on its first square',
      ],
      answer: 0,
      explain: 'With the defender in that corner the game is drawn.',
      fen: CORNER,
    },
  ],
};
