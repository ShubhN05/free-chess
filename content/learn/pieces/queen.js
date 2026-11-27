const QUEEN = '8/8/8/8/3Q4/8/8/8 w - -';

export default {
  id: 'queen',
  watch: [
    {
      fen: QUEEN,
      say: 'The queen is the strongest piece. She moves in straight lines and along diagonals.',
      arrows: [
        ['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4'],
        ['d4', 'a1'], ['d4', 'h8'], ['d4', 'a7'], ['d4', 'g1'],
      ],
    },
    { fen: QUEEN, say: 'Like a rook, she can go straight.', move: 'd4d8' },
    { fen: QUEEN, say: 'Like a bishop, she can go along a diagonal.', move: 'd4h8' },
    {
      fen: '8/8/8/8/3Q1P2/8/8/8 w - -',
      say: 'She cannot jump. With your own pawn on f4, she can go only as far as e4 that way.',
      marks: ['e4'],
    },
    {
      fen: QUEEN,
      say: 'She cannot move in an L shape. From d4 she cannot reach e6 or f5 in one move.',
      marks: ['e6', 'f5'],
    },
  ],
  tries: [
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/3Q4 w - -', piece: 'd1', stars: ['d5', 'h5', 'e8'],
      say: 'Take the queen to all three stars.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/Q7 w - -', piece: 'a1', stars: ['h8', 'h1'],
      say: 'Collect both stars in as few moves as you can.',
    },
    {
      goal: 'move', fen: '4k3/8/8/8/1n5Q/8/8/4K3 w - -', accept: ['h4b4'],
      say: 'Nothing protects the black knight. Capture it with your queen.',
      hint: 'Look along the fourth rank.',
    },
  ],
  checks: [
    {
      question: 'The queen moves like which two pieces together?',
      choices: ['Rook and bishop', 'Rook and knight', 'Bishop and knight'],
      answer: 0,
      explain: 'Straight lines like a rook, diagonals like a bishop.',
    },
    {
      question: 'Can the queen jump over pieces?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Only the knight jumps.',
    },
  ],
};
