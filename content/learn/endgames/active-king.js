const START = '8/4k3/8/8/4K3/4P3/8/8 w - -';
const CHASE = '8/8/8/8/6P1/2k5/8/7K b - -';

export default {
  id: 'active-king',
  watch: [
    {
      fen: START,
      say: 'With few pieces left, the king is hard to attack. Now it becomes a fighting piece.',
    },
    {
      fen: START, line: ['e4e5'],
      say: 'The king walks ahead of its pawn and pushes the other king back.',
      arrows: [['e5', 'e6']],
    },
    {
      fen: '8/8/8/8/3K4/8/8/7k w - -',
      say: 'A king in the centre reaches both sides of the board quickly.',
      marks: ['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'],
    },
    {
      fen: CHASE,
      say: 'An active king also defends. It can run to stop a pawn from queening.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: START, accept: ['e4d5', 'e4e5', 'e4f5'],
      say: 'White to move and win. Bring your king forward, ahead of the pawn.',
      wrong: 'That lets Black hold. The king should lead the way.',
      hint: 'Move the king up one rank.',
    },
    {
      goal: 'move', fen: CHASE, accept: ['c3d4'],
      say: 'You are Black. Only one king move catches the pawn. Find it.',
      wrong: 'Too slow: White’s king comes to help its pawn. Head for the pawn itself.',
    },
  ],
  checks: [
    {
      question: 'Why is the king strong in the endgame?',
      choices: [
        'Few pieces are left to attack it, so it can join in',
        'It can move two squares',
        'It cannot be put in check any more',
      ],
      answer: 0,
      explain: 'It can attack pawns and help its own to advance.',
    },
    {
      question: 'Where is the king usually best placed in an endgame?',
      choices: ['Near the centre and the pawns', 'In the corner', 'On its first square'],
      answer: 0,
      explain: 'From the middle it reaches either side.',
    },
  ],
};
