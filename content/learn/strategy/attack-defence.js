export default {
  id: 'attack-defence',
  watch: [
    {
      fen: '5rk1/5ppp/8/6N1/8/3Q4/8/6K1 w - -',
      say: 'An attack usually works when more pieces attack a point than can defend it.',
      arrows: [['d3', 'h7'], ['g5', 'h7']],
    },
    {
      fen: '5rk1/5ppp/8/6N1/8/3Q4/8/6K1 w - -',
      say: 'Queen and knight both aim at h7. Only the king defends it.',
      line: ['d3h7'],
    },
    {
      fen: '6k1/pb3ppp/8/3q4/8/8/PP2QPPP/6K1 w - -',
      say: 'To defend, first find the threat. Black’s queen and bishop both aim at g2.',
      arrows: [['d5', 'g2'], ['b7', 'g2']],
    },
    {
      fen: '6k1/pb3ppp/8/3q4/8/8/PP2QPPP/6K1 w - -',
      say: 'A pawn can block the line.',
      line: ['f2f3'],
    },
    {
      fen: '6k1/pb3ppp/8/3q4/8/8/PP2QPPP/6K1 w - -',
      say: 'Good defences: block, add a defender, move the target, or trade off an attacker.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '6k1/pb3ppp/8/3q4/8/8/PP2QPPP/6K1 w - -',
      squares: ['g2'],
      say: 'Black threatens mate. Tap the square where it would happen.',
      wrong: 'Follow where the black queen and bishop both point.',
    },
    {
      goal: 'mate',
      fen: '5rk1/5ppp/8/6N1/8/3Q4/8/6K1 w - -',
      moves: 1,
      say: 'Two pieces against one defender: give checkmate.',
      wrong: 'Aim at the pawn beside the black king that your knight also attacks.',
    },
  ],
  checks: [
    {
      question: 'When does an attack on a square usually succeed?',
      choices: [
        'When attackers outnumber defenders',
        'When it is your first move',
        'When both sides have one pawn',
      ],
      answer: 0,
      explain: 'Count both before you begin.',
    },
    {
      question: 'Which is a good way to defend?',
      choices: [
        'Trade off one of the attacking pieces',
        'Ignore the threat',
        'Move your king towards the attackers',
      ],
      answer: 0,
      explain: 'Fewer attackers, less danger.',
    },
  ],
};
