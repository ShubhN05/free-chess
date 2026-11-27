const HOME = '8/8/8/8/8/8/4P3/8 w - -';

export default {
  id: 'pawn',
  watch: [
    { fen: HOME, say: 'A pawn moves one square straight forward.', move: 'e2e3' },
    { fen: HOME, say: 'From its starting square it may go two squares, if both are empty.', move: 'e2e4' },
    {
      fen: '8/8/8/8/8/3p1p2/4P3/8 w - -',
      say: 'It captures differently from how it moves: one square diagonally forward.',
      arrows: [['e2', 'd3'], ['e2', 'f3']],
      move: 'e2d3',
    },
    {
      fen: '8/8/8/8/8/4p3/4P3/8 w - -',
      say: 'It cannot capture straight ahead. This pawn is blocked.',
      marks: ['e3'],
    },
    {
      fen: '8/8/8/8/4P3/8/8/8 w - -',
      say: 'A pawn never moves backwards.',
      marks: ['e5'],
    },
    {
      fen: '8/4P3/8/8/8/8/8/8 w - -',
      say: 'A pawn that reaches the far end must turn into a queen, rook, bishop or knight. This is promotion.',
      move: 'e7e8q',
    },
  ],
  tries: [
    {
      goal: 'stars', fen: HOME, piece: 'e2', stars: ['e4', 'e5'],
      say: 'March your pawn through both stars.',
      hint: 'The first move can be two squares.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/5n2/4n3/3P4/8 w - -', piece: 'd2', stars: ['e3', 'f4'],
      say: 'Capture both knights with your pawn.',
      hint: 'A pawn captures diagonally forward.',
    },
    {
      goal: 'move', fen: '4k3/8/8/8/8/8/2P5/4K3 w - -', accept: ['c2c4'],
      say: 'Move your pawn two squares forward.',
      wrong: 'Move the pawn two squares in one go.',
    },
  ],
  checks: [
    {
      question: 'How does a pawn capture?',
      choices: ['One square diagonally forward', 'One square straight forward', 'One square backwards'],
      answer: 0,
      explain: 'It moves straight but captures diagonally.',
    },
    {
      question: 'Can a pawn move backwards?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Pawns only go forward, so think before pushing one.',
    },
    {
      fen: '8/8/8/8/8/4n3/4P3/8 w - -',
      question: 'Can the pawn on e2 capture the knight in front of it?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'A pawn cannot capture straight ahead.',
    },
  ],
};
