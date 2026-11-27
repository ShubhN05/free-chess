export default {
  id: 'piece-values',
  watch: [
    { fen: '8/8/8/8/4P3/8/8/8 w - -', say: 'Players count pieces in points to compare them. A pawn is worth 1.' },
    { fen: '8/8/8/8/2N2B2/8/8/8 w - -', say: 'A knight and a bishop are usually worth about 3 each.' },
    { fen: '8/8/8/8/4R3/8/8/8 w - -', say: 'A rook is worth about 5.' },
    { fen: '8/8/8/8/4Q3/8/8/8 w - -', say: 'A queen is worth about 9.' },
    {
      fen: '4k3/8/8/8/8/8/8/4K3 w - -',
      say: 'The king has no point value, because losing it ends the game. The other numbers are only a guide.',
    },
    {
      fen: '4k3/8/2p5/3r4/8/4N3/8/4K3 w - -',
      say: 'Here a knight, worth 3, captures a rook, worth 5.',
      move: 'e3d5',
    },
    {
      fen: '4k3/8/2p5/3N4/8/8/8/4K3 b - -',
      say: 'Black takes the knight back, but White still gained 2 points. That is usually a good trade.',
      move: 'c6d5',
    },
  ],
  tries: [
    {
      goal: 'move', fen: '4k3/8/8/2q3r1/4N3/8/8/4K3 w - -', accept: ['e4c5'],
      say: 'Your knight can capture either piece. Take the one worth more.',
      wrong: 'Count the points: which black piece is worth more?',
    },
    {
      goal: 'move', fen: '4k3/1p3p2/2n3r1/8/4B3/8/8/4K3 w - -', accept: ['e4g6'],
      say: 'Both black pieces are protected. Which capture with your bishop gains points?',
      wrong: 'Look for the capture that wins more points than you could lose.',
      hint: 'A rook is worth more than your bishop.',
    },
  ],
  checks: [
    {
      question: 'About how many points is a rook worth?',
      choices: ['5', '3', '9'],
      answer: 0,
      explain: 'Pawn 1, knight 3, bishop 3, rook 5, queen 9.',
    },
    {
      question: 'Which is usually worth more?',
      choices: ['A rook', 'A knight', 'A pawn'],
      answer: 0,
      explain: 'A rook is about 5 points, a knight about 3.',
    },
    {
      question: 'You give up a bishop and win a rook. Is that usually good?',
      choices: ['Yes', 'No'],
      answer: 0,
      explain: 'You give about 3 points and win about 5.',
    },
  ],
};
