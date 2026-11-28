const START = '1K1k4/1P6/8/8/8/8/r7/2R5 w - -';
const BRIDGE = '8/1P2k3/8/1K6/3R4/8/8/1r6 w - -';

export default {
  id: 'lucena',
  watch: [
    {
      fen: START,
      say: 'The Lucena position: your pawn is one step from queening, but your own king is in its way.',
      marks: ['b8', 'b7'],
    },
    {
      fen: START, line: ['c1d1', 'd8e7'],
      say: 'First a rook check drives the black king further from the pawn.',
    },
    {
      fen: '1K6/1P2k3/8/8/8/8/r7/3R4 w - -', line: ['d1d4'],
      say: 'The rook goes to the fourth rank. It will be the “bridge” that shields your king.',
      arrows: [['d4', 'b4']],
    },
    {
      fen: '1K6/1P2k3/8/8/3R4/8/r7/8 b - -', line: ['a2a1', 'b8c7', 'a1c1', 'c7b6', 'c1b1'],
      say: 'The king steps out. Black can only keep checking from behind.',
    },
    {
      fen: '8/1P2k3/1K6/8/3R4/8/8/1r6 w - -', line: ['b6c6', 'b1c1', 'c6b5', 'c1b1'],
      say: 'The king walks down towards the rook.',
    },
    {
      fen: BRIDGE, line: ['d4b4'],
      say: 'The bridge: the rook blocks the check, and the pawn will queen.',
      marks: ['b4'],
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: ['c1d1', 'd8e7', 'd1d4'],
      say: 'Start the method: check with the rook, then place it on the fourth rank.',
      wrong: 'Other moves may keep the win, but practise the method: d1, then d4.',
    },
    {
      goal: 'move', fen: BRIDGE, accept: ['d4b4'],
      say: 'Black is checking your king. Block with your rook to finish the bridge.',
      wrong: 'Other moves may win in time. Here, put the rook between king and checker.',
    },
  ],
  checks: [
    {
      question: 'In the Lucena position, what is the rook’s “bridge” for?',
      choices: ['To block checks so the king can leave the pawn', 'To capture the enemy king', 'To stop your own pawn'],
      answer: 0,
      explain: 'Without a shield the king is checked back and forth.',
    },
    {
      question: 'Who usually wins the Lucena position?',
      choices: ['The side with the pawn', 'The side without the pawn', 'It is always a draw'],
      answer: 0,
      explain: 'That is why players try to reach it.',
      fen: START,
    },
  ],
};
