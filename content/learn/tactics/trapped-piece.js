const BISHOP = '4k3/5ppp/p2p4/1pp5/4P3/1B6/PPP2PPP/4K3 b - -';
const KNIGHT = '4k3/1p3ppp/2p5/n7/8/3P4/PPP2PPP/4K3 w - -';

export default {
  id: 'trapped-piece',
  watch: [
    {
      fen: BISHOP,
      say: 'A trapped piece has no safe square left. Look at White’s bishop on b3.',
      marks: ['a4', 'c4'],
    },
    {
      fen: BISHOP, line: ['c5c4'],
      say: 'A pawn attacks the bishop, and every square it can reach is covered. It is lost.',
    },
    {
      fen: KNIGHT,
      say: 'Knights on the edge have few squares. This one has only four.',
      marks: ['b7', 'c6', 'c4', 'b3'],
    },
    {
      fen: KNIGHT, line: ['b2b4'],
      say: 'The pawn attacks it. Two squares hold black pawns and the other two are guarded.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: BISHOP, accept: ['c5c4'],
      say: 'You are Black. Trap the white bishop and win it.',
      wrong: 'Attack the bishop with a pawn that your other pawn protects.',
    },
    {
      goal: 'move', fen: KNIGHT, accept: ['b2b4'],
      say: 'Trap the black knight on a5.',
      wrong: 'Which pawn can attack it?',
    },
  ],
  checks: [
    {
      question: 'Which pieces are often trapped on the edge of the board?',
      choices: ['Knights and bishops', 'Kings after castling', 'Pawns on their first square'],
      answer: 0,
      explain: 'At the edge they have fewer squares.',
      fen: KNIGHT,
    },
    {
      question: 'Before grabbing a far-away pawn, what should you ask?',
      choices: ['How my piece will get back', 'Whether it is white or black', 'How long the game has lasted'],
      answer: 0,
      explain: 'Many pieces are trapped after taking a pawn.',
    },
  ],
};
