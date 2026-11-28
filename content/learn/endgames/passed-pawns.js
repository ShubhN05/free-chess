const PASSED = '8/5pkp/8/3P4/8/8/5PKP/8 w - -';
const BREAK = '7k/ppp5/8/PPP5/8/8/8/7K w - -';
const OUTSIDE = '8/8/6k1/P5p1/8/8/6K1/8 w - -';

export default {
  id: 'passed-pawns',
  watch: [
    {
      fen: PASSED,
      say: 'A passed pawn has no enemy pawn ahead of it or on the files beside it.',
      marks: ['d5'],
    },
    {
      fen: OUTSIDE,
      say: 'An “outside” passed pawn, far from the other pawns, is a decoy: the enemy king must go after it.',
      marks: ['a5'],
    },
    {
      fen: BREAK,
      say: 'Pawns can force one of them through. The black king is too far away to help.',
    },
    {
      fen: BREAK, line: ['b5b6', 'a7b6', 'c5c6', 'b7c6', 'a5a6'],
      say: 'Two pawns are given up, and the third cannot be stopped.',
    },
    {
      fen: '7k/2p5/Ppp5/8/8/8/8/7K b - -', line: ['c6c5', 'a6a7', 'c5c4', 'a7a8q'],
      say: 'White queens first and wins.',
    },
  ],
  tries: [
    {
      goal: 'tap', fen: PASSED, squares: ['d5'],
      say: 'Tap the passed pawn.',
      wrong: 'Is there an enemy pawn ahead of that one, or on a file beside it?',
    },
    {
      goal: 'move', fen: BREAK, accept: ['b5b6'],
      say: 'Break through: find the pawn move that wins.',
      wrong: 'Black can hold those pawns. Start in the middle.',
      hint: 'Push the middle pawn of the three.',
    },
  ],
  checks: [
    {
      question: 'What makes a pawn “passed”?',
      choices: [
        'No enemy pawn can stop it or capture it on its way',
        'It has crossed the middle of the board',
        'It has already moved twice',
      ],
      answer: 0,
      explain: 'Only enemy pieces can stop it.',
    },
    {
      question: 'Why is an outside passed pawn useful?',
      choices: [
        'It pulls the enemy king away from the other pawns',
        'It moves faster than other pawns',
        'It cannot be captured',
      ],
      answer: 0,
      explain: 'While the king is busy, yours can collect pawns elsewhere.',
      fen: OUTSIDE,
    },
  ],
};
