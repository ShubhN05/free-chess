const BOTH = '4k3/8/8/8/8/8/8/R3K2R w KQ -';

export default {
  id: 'castling',
  watch: [
    { fen: BOTH, say: 'Castling moves two pieces in one turn: your king and one of your rooks.' },
    {
      fen: BOTH,
      say: 'Short castling: the king goes two squares toward the rook, and the rook jumps over it.',
      move: 'e1g1',
    },
    {
      fen: BOTH,
      say: 'Long castling, on the queen’s side: the king again goes two squares.',
      move: 'e1c1',
    },
    { fen: BOTH, say: 'It is allowed only if the king and that rook have never moved in this game.' },
    {
      fen: '4k3/8/8/8/8/8/8/R2QK1NR w KQ -',
      say: 'Every square between the king and the rook must be empty. Here neither side is ready.',
      marks: ['d1', 'g1'],
    },
    {
      fen: '4kr2/8/8/8/8/8/8/4K2R w K -',
      say: 'No castling while in check or into check, and the king may not cross an attacked square. Here the rook attacks f1.',
      marks: ['f1'],
      arrows: [['f8', 'f1']],
    },
    { fen: BOTH, say: 'With real pieces, move the king first, then the rook.' },
  ],
  tries: [
    {
      goal: 'move', fen: BOTH, accept: ['e1g1'],
      say: 'Castle short. Move your king two squares.',
      wrong: 'That is not short castling. The king goes two squares to the right.',
    },
    {
      goal: 'move', fen: BOTH, accept: ['e1c1'],
      say: 'Now castle long.',
      wrong: 'That is not long castling. The king goes two squares to the left.',
    },
    {
      goal: 'move', fen: '4kr2/8/8/8/8/8/8/R3K2R w KQ -', accept: ['e1c1'],
      say: 'Only one side is allowed here. Castle that way.',
      wrong: 'Find the side where the king crosses no attacked square, and castle there.',
      hint: 'The black rook covers f1.',
    },
  ],
  checks: [
    {
      question: 'How does the king move when castling?',
      choices: ['Two squares toward a rook', 'One square toward a rook', 'Onto the rook’s square'],
      answer: 0,
      explain: 'The king goes two squares and the rook lands on the square it crossed.',
    },
    {
      question: 'Can you castle while your king is in check?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'First get out of check in another way.',
    },
    {
      question: 'Your king moved and later came back. Can you still castle?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Once the king has moved, castling is lost for the whole game.',
    },
  ],
};
