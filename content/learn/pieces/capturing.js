export default {
  id: 'capturing',
  watch: [
    {
      fen: '4k3/8/8/3n4/8/8/8/3RK3 w - -',
      say: 'To capture, move your piece onto an enemy piece and take that piece off the board.',
      move: 'd1d5',
    },
    {
      fen: '4k3/8/2p5/3n4/8/8/8/3RK3 w - -',
      say: 'Look first. This knight is protected: if you capture it, the pawn can capture back.',
      arrows: [['c6', 'd5']],
    },
    {
      fen: '4k3/8/2p5/3R4/8/8/8/4K3 b - -',
      say: 'The rook took the knight, and now the pawn takes the rook. Giving a rook for a knight is a bad deal.',
      move: 'c6d5',
    },
    {
      fen: '4k3/8/8/6b1/8/8/8/4K1R1 w - -',
      say: 'A piece that nothing protects is called free. Free pieces are worth looking for on every move.',
      move: 'g1g5',
    },
    {
      fen: '4k3/8/8/8/8/8/8/4K3 w - -',
      say: 'Capturing is a choice, except when it is your only legal move. The king itself is never captured.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: '4k3/8/2p5/3n3b/8/8/8/3RK2R w - -', accept: ['h1h5'],
      say: 'One black piece is free. Capture it.',
      wrong: 'Look for the black piece that nothing protects.',
      hint: 'The pawn protects the knight. Who protects the bishop?',
    },
    {
      goal: 'move', fen: '4k3/8/7r/8/8/8/8/2B1K3 w - -', accept: ['c1h6'],
      say: 'Capture the free rook with your bishop.',
      hint: 'Follow the diagonal from your bishop.',
    },
    {
      goal: 'move', fen: '4k3/8/8/3q4/4P3/8/8/4K3 w - -', accept: ['e4d5'],
      say: 'Your pawn can capture something valuable. Find the capture.',
      hint: 'Pawns capture diagonally.',
    },
  ],
  checks: [
    {
      question: 'What does it mean that a piece is protected?',
      choices: [
        'Another piece can capture back if it is taken',
        'It can never be captured',
        'It cannot move',
      ],
      answer: 0,
      explain: 'A protected piece can be captured, but the capture can be answered.',
    },
    {
      fen: '4k3/8/8/8/8/8/8/4K3 w - -',
      question: 'Can the king be captured and taken off the board?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'The game ends when a king is trapped, before it could ever be taken.',
    },
  ],
};
