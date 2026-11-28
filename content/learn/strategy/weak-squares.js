export default {
  id: 'weak-squares',
  watch: [
    {
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      say: 'A weak square is one that pawns can no longer guard.',
      marks: ['f6', 'h6'],
    },
    {
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      say: 'Black pushed the g pawn, and the bishop that covered those squares is gone.',
      arrows: [['g7', 'g6']],
    },
    {
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      say: 'White’s bishop steps onto one of the holes, close to the king.',
      line: ['c1h6'],
    },
    {
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      say: 'Weak squares of one colour are most serious when the bishop of that colour has been traded.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      squares: ['f6', 'h6'],
      say: 'Tap the two weak squares beside Black’s g pawn.',
      wrong: 'Which squares next to g6 and on the sixth rank can no black pawn guard?',
    },
    {
      goal: 'move',
      fen: '6k1/5p1p/6p1/8/8/8/5PPP/2B3K1 w - -',
      accept: ['c1h6'],
      say: 'Use a weak square: bring your bishop close to the black king.',
      wrong: 'Which square near the king can no pawn attack?',
    },
  ],
  checks: [
    {
      question: 'Why do weak squares last?',
      choices: [
        'Pawns cannot move backwards to guard them again',
        'The rules mark them',
        'Only kings may use them',
      ],
      answer: 0,
      explain: 'Once the pawn has gone past, it cannot return.',
    },
    {
      question: 'When are weak dark squares most dangerous?',
      choices: ['When your dark bishop is gone', 'When you have two dark bishops', 'At move one'],
      answer: 0,
      explain: 'Nothing is left to cover them.',
    },
  ],
};
