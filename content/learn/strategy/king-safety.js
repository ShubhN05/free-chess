export default {
  id: 'king-safety',
  watch: [
    {
      fen: 'r2q1rk1/ppp2ppp/2n2n2/3p4/3P4/2N2N2/PPP2PPP/R2Q1RK1 w - -',
      say: 'A king behind three unmoved pawns is usually safe in the middle game.',
      marks: ['f2', 'g2', 'h2'],
    },
    {
      fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -',
      say: 'Castling takes the king away from the centre and brings a rook into play.',
      move: 'e1g1',
    },
    {
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/6K1 w - -',
      say: 'Each pawn move in front of the king leaves squares it can no longer guard.',
      marks: ['f6', 'h6'],
    },
    {
      fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - -',
      say: 'Open lines towards your king are dangerous. Think twice before trading or pushing those pawns.',
      arrows: [['g1', 'g2']],
    },
    {
      fen: '6k1/5ppp/8/8/8/8/5PPP/6K1 w - -',
      say: 'In the endgame, with few pieces left, the king can usually come out again.',
    },
  ],
  tries: [
    {
      goal: 'move',
      fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -',
      accept: ['e1g1'],
      say: 'Put your king in safety.',
      wrong: 'There is one move that shelters the king and develops a rook.',
    },
    {
      goal: 'tap',
      fen: '6k1/5p1p/8/8/8/8/5PPP/6K1 w - -',
      squares: ['g7'],
      say: 'A black pawn is missing from the king’s shelter. Tap the square it started on.',
      wrong: 'Which of the three squares in front of the black king is empty?',
    },
  ],
  checks: [
    {
      question: 'When is a king usually safest in the middle game?',
      choices: ['Castled behind unmoved pawns', 'In the centre', 'In front of its pawns'],
      answer: 0,
      explain: 'The pawns form a shield.',
    },
    {
      question: 'Why be careful with pawns in front of your king?',
      choices: [
        'Pawns cannot move back, so weak squares stay weak',
        'They are worth more than rooks',
        'The rules forbid moving them',
      ],
      answer: 0,
      explain: 'A pawn move is permanent.',
    },
  ],
};
