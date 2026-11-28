const SHUT = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - -';
const THREAT = '3r2k1/5ppp/8/8/8/8/5PPP/6K1 w - -';
const TWO = '2rr2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - -';

export default {
  id: 'back-rank',
  watch: [
    {
      fen: SHUT,
      say: 'The back rank is a player’s first rank. A king there can be trapped by its own pawns.',
      marks: ['f7', 'g7', 'h7'],
    },
    {
      fen: SHUT,
      say: 'One rook check is enough: this is a back rank mate.',
      line: ['d1d8'],
    },
    {
      fen: THREAT,
      say: 'It can happen to you too. Moving one pawn gives your king a way out.',
      line: ['h2h3'],
      marks: ['h2'],
    },
    {
      fen: '3r2k1/5ppp/8/8/8/7P/5PP1/6K1 b - -',
      say: 'Now the same check does no harm: the king steps to h2.',
      line: ['d8d1', 'g1h2'],
    },
    {
      fen: TWO,
      say: 'Two rooks on one file can break through a defended back rank.',
      line: ['d2d8', 'c8d8', 'd1d8'],
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '6k1/5ppp/8/8/8/8/5PPP/1Q4K1 w - -', moves: 1,
      say: 'Black’s king has no way out. Mate it with your queen.',
      wrong: 'Not mate. Look at Black’s back rank.',
    },
    {
      goal: 'mate', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - -', moves: 2,
      say: 'Black has one defender too few. Checkmate in two moves.',
      wrong: 'That does not force mate in time. Which piece can you capture with check?',
      wrongLater: 'The first move was right. Now find the move that gives checkmate.',
    },
    {
      goal: 'move', fen: THREAT, defend: true,
      accept: ['g1f1', 'f2f3', 'f2f4', 'g2g3', 'g2g4', 'h2h3', 'h2h4'],
      say: 'Black threatens mate on your back rank. Make your king safe.',
      wrong: 'Black could still mate you. Give your king a square to run to.',
      hint: 'Move one of the pawns in front of your king.',
    },
  ],
  checks: [
    {
      question: 'What makes a back rank mate possible?',
      choices: [
        'The king is shut in behind its own pawns',
        'The king stands in the centre',
        'Both queens are gone',
      ],
      answer: 0,
      explain: 'With no square to run to, one check on that rank can be mate.',
    },
    {
      question: 'How can you often prevent it?',
      choices: ['Move a pawn so the king has an escape square', 'Never castle', 'Trade all your pawns'],
      answer: 0,
      explain: 'Players call that escape square “luft”, German for air.',
    },
  ],
};
