export default {
  id: 'outposts',
  watch: [
    {
      fen: '6k1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/6K1 w - -',
      say: 'An outpost is a square in the enemy half that your pawn guards and no enemy pawn can attack.',
      marks: ['d5'],
    },
    {
      fen: '6k1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/6K1 w - -',
      say: 'Black has no c pawn or e pawn left to chase a piece from d5.',
      arrows: [['e4', 'd5']],
    },
    {
      fen: '6k1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/6K1 w - -',
      say: 'A knight is the ideal guest for an outpost.',
      line: ['c3d5'],
    },
    {
      fen: '6k1/pp3ppp/3p4/3N4/4P3/8/PPP2PPP/6K1 w - -',
      say: 'From d5 the knight reaches into both sides of Black’s camp.',
      arrows: [['d5', 'b6'], ['d5', 'f6'], ['d5', 'c7'], ['d5', 'e7']],
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '6k1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/6K1 w - -',
      squares: ['d5'],
      say: 'Tap the outpost square near the centre.',
      wrong: 'Which square is guarded by your pawn and safe from every black pawn?',
    },
    {
      goal: 'move',
      fen: '6k1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/6K1 w - -',
      accept: ['c3d5'],
      say: 'Place your knight on the outpost.',
      wrong: 'Move the knight to the square your pawn protects.',
    },
  ],
  checks: [
    {
      question: 'What makes a square an outpost?',
      choices: [
        'Your pawn guards it and enemy pawns cannot attack it',
        'It is on the edge',
        'A king stands there',
      ],
      answer: 0,
      explain: 'A piece there is hard to remove.',
    },
    {
      question: 'Which piece gains most from an outpost?',
      choices: ['The knight', 'The rook', 'The king'],
      answer: 0,
      explain: 'A knight needs to be close to its targets.',
    },
  ],
};
