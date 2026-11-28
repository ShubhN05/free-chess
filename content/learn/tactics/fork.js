const ROOK = 'r3k3/8/8/1N6/8/8/8/6K1 w - -';
const PAWN = '4k3/8/2r1n3/8/3P4/8/8/4K3 w - -';

export default {
  id: 'fork',
  watch: [
    {
      fen: ROOK,
      say: 'A fork is one piece attacking two or more things at once. Only one of them can usually be saved.',
    },
    {
      fen: ROOK, line: ['b5c7', 'e8d7', 'c7a8'],
      say: 'The knight gives check and attacks the rook. The king must move, so the rook is lost.',
    },
    {
      fen: PAWN, line: ['d4d5'],
      say: 'Even a pawn can fork. This one attacks a rook and a knight together.',
    },
    {
      fen: 'r3k3/2N5/8/8/8/8/8/6K1 b - -',
      say: 'Forks with check are the strongest, because the king has to be answered first.',
      arrows: [['c7', 'e8'], ['c7', 'a8']],
    },
  ],
  tries: [
    {
      goal: 'line', fen: '2q3k1/5ppp/8/3N4/8/8/5PPP/6K1 w - -', side: 'w',
      line: ['d5e7', 'g8f8', 'e7c8'],
      say: 'Fork the king and queen with your knight, then take the queen.',
      wrong: 'Find a knight check that also attacks the queen.',
    },
    {
      goal: 'line', fen: '6k1/5pp1/7p/r7/8/8/5PPP/3Q2K1 w - -', side: 'w',
      line: ['d1d8', 'g8h7', 'd8a5'],
      say: 'Use your queen to attack the king and the rook at once, then take the rook.',
      wrong: 'Look for a queen check that also points at the rook.',
    },
  ],
  checks: [
    {
      question: 'What is a fork?',
      choices: ['One piece attacking two or more targets', 'Two pieces attacking one target', 'A move that offers a draw'],
      answer: 0,
      explain: 'The defender usually cannot save both.',
    },
    {
      question: 'Which pieces can fork?',
      choices: ['Any piece, even a pawn or the king', 'Only the knight', 'Only the queen'],
      answer: 0,
      explain: 'Knights are famous for it, but every piece can.',
    },
  ],
};
