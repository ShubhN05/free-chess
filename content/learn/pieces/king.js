const KING = '8/8/8/8/4K3/8/8/8 w - -';

export default {
  id: 'king',
  watch: [
    {
      fen: KING,
      say: 'The king moves one square in any direction.',
      marks: ['d3', 'e3', 'f3', 'd4', 'f4', 'd5', 'e5', 'f5'],
    },
    { fen: KING, say: 'One step at a time.', move: 'e4f5' },
    {
      fen: '8/8/8/3r4/8/8/8/4K3 w - -',
      say: 'A king may never step where an enemy could capture it. The rook covers d1 and d2.',
      marks: ['d1', 'd2'],
      arrows: [['d5', 'd1']],
    },
    {
      fen: '8/8/4k3/8/4K3/8/8/8 w - -',
      say: 'Two kings can never stand next to each other. The marked squares are closed to both.',
      marks: ['d5', 'e5', 'f5'],
    },
    {
      fen: KING,
      say: 'The king matters most. If it is attacked and cannot escape, the game is lost.',
    },
  ],
  tries: [
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/4K3 w - -', piece: 'e1', stars: ['e3', 'g3'],
      say: 'Walk your king to both stars.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/8/2p5/K7 w - -', piece: 'a1', stars: ['e1'],
      say: 'Walk to the star. Do not step where the pawn could capture your king.',
      hint: 'The pawn guards b1 and d1. You may also capture the pawn.',
    },
    {
      goal: 'move', fen: '7k/8/8/8/8/8/4r3/4K3 w - -', accept: ['e1e2'],
      say: 'The black rook attacks your king, and nothing protects the rook. Capture it.',
      wrong: 'Nothing protects that rook, so your king can take it.',
    },
  ],
  checks: [
    {
      question: 'How far can the king usually move?',
      choices: ['One square', 'Two squares', 'As far as it likes'],
      answer: 0,
      explain: 'One square in any direction. Castling, a special move, comes later.',
    },
    {
      question: 'May a king move next to the other king?',
      choices: ['No, never', 'Yes, if it is careful'],
      answer: 0,
      explain: 'It would be stepping where it could be captured.',
    },
    {
      fen: '7k/8/8/8/8/3r4/8/4K3 w - -',
      question: 'The white king is on e1. Which square is safe for it?',
      choices: ['f2', 'd1', 'd2'],
      answer: 0,
      explain: 'The rook covers the d-file and the third rank, not f2.',
    },
  ],
};
