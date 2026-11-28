const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'flank-openings',
  watch: [
    { fen: START, say: 'Flank openings leave the two centre pawns at home at first and fight for the centre from the side.' },
    {
      fen: START, line: ['c2c4'],
      say: 'English Opening: 1.c4 controls d5 from the side. Plan: knight to c3 and bishop to g2, pressing the centre.',
    },
    {
      fen: START, line: ['g1f3', 'd7d5', 'c2c4'],
      say: 'Réti Opening: a knight comes first, then c4 challenges the d pawn. Plan: bishop to g2 and pressure from a distance.',
    },
    {
      fen: START, line: ['g1f3', 'd7d5', 'g2g3'],
      say: 'King’s Indian Attack: White sets up as in the King’s Indian Defence. Plan: Bg2, castle, d3, and later e4.',
    },
    {
      fen: START, line: ['f2f4'],
      say: 'Bird’s Opening: 1.f4 takes control of e5. Plan: develop with Nf3 and play on the kingside, keeping your king safe.',
    },
    {
      fen: START, line: ['c2c4', 'e7e6', 'd2d4', 'd7d5'],
      say: 'Here an English start has become a Queen’s Gambit. Reaching a known position by another order is called transposing.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g2g3'],
      say: 'Play the English Opening: c4, knight to c3, then g3.',
      wrong: 'The order is c4, Nc3, g3.',
    },
    {
      goal: 'line', fen: START, side: 'w',
      line: ['g1f3', 'd7d5', 'g2g3', 'g8f6', 'f1g2', 'e7e6', 'e1g1'],
      say: 'Play the King’s Indian Attack: Nf3, g3, Bg2, then castle.',
      wrong: 'The order is Nf3, g3, Bg2, castle.',
    },
  ],
  checks: [
    {
      question: 'Which move begins the English Opening?',
      choices: ['1.c4', '1.f4', '1.d4'],
      answer: 0,
      explain: '1.f4 is Bird’s Opening.',
    },
    {
      question: 'What does “to transpose” mean?',
      choices: [
        'To reach a known position by a different move order',
        'To swap the colours of the pieces',
        'To take a move back',
      ],
      answer: 0,
      explain: 'Many openings can turn into one another.',
    },
  ],
};
