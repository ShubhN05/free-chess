const LOOSE = '6k1/5pp1/7p/3n4/8/8/5PPP/3R2K1 w - -';
const GUARDED = '6k1/5ppp/2p5/3n4/8/8/5PPP/3Q2K1 w - -';

export default {
  id: 'free-pieces',
  watch: [
    {
      fen: LOOSE,
      say: 'A piece is free, or “hanging”, when nothing can take back after you capture it.',
      marks: ['d5'],
    },
    {
      fen: LOOSE,
      say: 'Nothing guards this knight, so the rook takes it and stays safe.',
      line: ['d1d5'],
    },
    {
      fen: GUARDED,
      say: 'Here a pawn guards the knight. If the queen takes it, the pawn takes the queen.',
      line: ['d1d5', 'c6d5'],
    },
    {
      fen: GUARDED,
      say: 'Before every move ask two things: what can I take, and what of mine can be taken?',
      arrows: [['c6', 'd5']],
    },
  ],
  tries: [
    {
      goal: 'move', fen: LOOSE, accept: ['d1d5'],
      say: 'One black piece has no guard. Take it.',
      wrong: 'Look for a black piece that nothing protects.',
    },
    {
      goal: 'move', fen: '6k1/p4ppp/1p6/2b1n3/8/5N2/5PPP/2R3K1 w - -', accept: ['f3e5'],
      say: 'Two black pieces can be taken, but only one is free. Win it.',
      wrong: 'Check which black piece has a guard behind it.',
      hint: 'The pawn on b6 guards one of them.',
    },
  ],
  checks: [
    {
      question: 'When is a piece “hanging”?',
      choices: [
        'When it can be taken and nothing can take back',
        'When it stands on the edge of the board',
        'When it has not moved yet',
      ],
      answer: 0,
      explain: 'A hanging piece costs its owner the whole piece.',
    },
    {
      question: 'A knight is guarded by a pawn. Should your queen take it?',
      choices: ['No, the queen is worth far more than the knight', 'Yes, always take pieces', 'Yes, pawns do not count'],
      answer: 0,
      explain: 'You would get 3 points and lose 9.',
      fen: GUARDED,
    },
  ],
};
