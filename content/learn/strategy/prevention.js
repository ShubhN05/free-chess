export default {
  id: 'prevention',
  watch: [
    {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      say: 'Strong players ask what the other side wants to do, and stop it before it happens.',
    },
    {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      say: 'Black’s bishop would like to come to g4 and pin the knight.',
      arrows: [['c8', 'g4']],
    },
    {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      say: 'A small pawn move takes that square away.',
      line: ['h2h3'],
    },
    {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N1P/PPPP1PP1/RNBQKB1R b KQkq -',
      say: 'Now the bishop cannot use g4 safely. This is called prevention, or prophylaxis.',
      marks: ['g4'],
    },
    {
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      say: 'Do not stop every little idea: choose the ones that would really hurt.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      squares: ['g4'],
      say: 'Tap the square from which Black’s bishop would pin your knight.',
      wrong: 'Follow the bishop’s diagonal from c8 until it faces your knight and queen.',
    },
    {
      goal: 'move',
      fen: 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -',
      accept: ['h2h3'],
      say: 'Stop the pin before it happens, with a small pawn move.',
      wrong: 'Guard the g4 square with a pawn.',
    },
  ],
  checks: [
    {
      question: 'What is prophylaxis?',
      choices: [
        'Stopping the opponent’s idea in advance',
        'Attacking with every piece',
        'Resigning early',
      ],
      answer: 0,
      explain: 'Preventing a problem is often easier than solving it.',
    },
    {
      question: 'What question helps most?',
      choices: [
        'What would my opponent do if it were their turn?',
        'How many moves have been played?',
        'Which piece is prettiest?',
      ],
      answer: 0,
      explain: 'It shows you the threats before they arrive.',
    },
  ],
};
