const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'notation',
  watch: [
    { fen: START, say: 'Moves can be written down. “1.e4 e5” means that on move 1 White played e4 and Black answered e5.' },
    { fen: START, say: 'Pieces have letters: K king, Q queen, R rook, B bishop, N knight. Pawns have no letter.' },
    { fen: START, say: 'Nf3 means that a knight moves to f3.', move: 'g1f3' },
    {
      fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - -',
      say: 'x means a capture. exd5 says that the pawn on the e-file captures on d5.',
      move: 'e4d5',
    },
    {
      fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - -',
      say: '+ means check and # means checkmate. This move is written Ra8#.',
      move: 'a1a8',
    },
    {
      fen: '4k3/8/8/8/8/8/8/4K2R w K -',
      say: 'Castling is written O-O on the short side and O-O-O on the long side.',
      move: 'e1g1',
    },
    {
      fen: '8/4P1k1/8/8/8/8/8/4K3 w - -',
      say: 'For promotion, add the new piece: e8=Q.',
      move: 'e7e8q',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: ['e2e4', 'e7e5', 'g1f3', 'b8c6'],
      say: 'Play these moves for White: 1.e4 and 2.Nf3.',
      wrong: 'Check the square: the first move is e4, the second is Nf3.',
    },
    {
      goal: 'line', fen: START, side: 'w', line: ['d2d4', 'd7d5', 'c1f4', 'g8f6'],
      say: 'Now play 1.d4 and 2.Bf4.',
      wrong: 'First a pawn to d4, then a bishop to f4.',
    },
    {
      goal: 'line', fen: START, side: 'w',
      line: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'],
      say: 'Play 1.e4, 2.Bc4, 3.Qh5 and 4.Qxf7#.',
      wrong: 'Read the move again: the letter names the piece, then comes the square.',
    },
  ],
  checks: [
    {
      question: 'Which letter stands for the knight?',
      choices: ['N', 'K', 'H'],
      answer: 0,
      explain: 'K is already the king, so the knight uses N.',
    },
    {
      question: 'What does x mean in Bxe5?',
      choices: ['A capture', 'Check', 'A mistake'],
      answer: 0,
      explain: 'Bxe5: a bishop captures on e5.',
    },
    {
      question: 'What does O-O mean?',
      choices: ['Short castling', 'Long castling', 'A draw'],
      answer: 0,
      explain: 'Two circles for the short side, three for the long side.',
    },
  ],
};
