const ROOK = '8/8/8/8/3R4/8/8/8 w - -';

export default {
  id: 'rook',
  watch: [
    {
      fen: ROOK,
      say: 'The rook moves in straight lines: up, down, left and right.',
      arrows: [['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4']],
    },
    { fen: ROOK, say: 'It goes as many empty squares as you like.', move: 'd4d7' },
    {
      fen: '8/8/8/8/3R2P1/8/8/8 w - -',
      say: 'It cannot jump. With your own pawn on g4, the rook can go only as far as f4 that way.',
      marks: ['e4', 'f4'],
    },
    {
      fen: '8/8/8/8/3R2p1/8/8/8 w - -',
      say: 'It captures by moving onto an enemy piece, which then leaves the board.',
      move: 'd4g4',
    },
  ],
  tries: [
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/R7 w - -', piece: 'a1', stars: ['a5', 'e5'],
      say: 'A star is a square to visit. Take the rook to both stars.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/R2N4 w - -', piece: 'a1', stars: ['h1'],
      say: 'Your own knight is in the way. Find another road to the star.',
      hint: 'Leave the first rank, go across, then come back down.',
    },
    {
      goal: 'stars', fen: '8/8/8/1p6/p7/8/8/R7 w - -', piece: 'a1', stars: ['a8'],
      say: 'A guarded square is one an enemy could capture on. Reach the star without stopping there.',
      hint: 'The pawn on b5 guards the pawn on a4. Go round.',
    },
  ],
  checks: [
    {
      question: 'How does a rook move?',
      choices: ['In straight lines', 'Along diagonals', 'In an L shape'],
      answer: 0,
      explain: 'Up, down, left or right.',
    },
    {
      question: 'Can a rook jump over a piece?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Any piece in its way stops it.',
    },
    {
      fen: '8/8/8/8/R2p4/8/8/8 w - -',
      question: 'This rook is on a4. Which of these squares can it move to?',
      choices: ['d4', 'h4', 'b5'],
      answer: 0,
      explain: 'It can capture the pawn on d4, but cannot pass it.',
    },
  ],
};
