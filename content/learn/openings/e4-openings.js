const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const ITALIAN = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'];

export default {
  id: 'e4-openings',
  watch: [
    {
      fen: START,
      say: 'These openings begin 1.e4 e5. A gambit is an opening that gives up material, usually a pawn, for quick play.',
    },
    {
      fen: START, line: ITALIAN,
      say: 'Italian Game: 1.e4 e5 2.Nf3 Nc6 3.Bc4. The bishop aims at f7. Plan: castle, then prepare c3 and d4 to build the centre.',
    },
    {
      fen: START, line: [...ITALIAN, 'f8c5'],
      say: 'Giuoco Piano: Black answers 3...Bc5, aiming at f2. The name means “quiet game”. Plan: play c3, develop calmly and push in the centre.',
    },
    {
      fen: START, line: [...ITALIAN, 'f8c5', 'b2b4'],
      say: 'Evans Gambit: 4.b4 gives a pawn to chase the bishop. Plan: if Black takes it, play c3 and d4 and attack quickly.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'],
      say: 'Ruy Lopez: 3.Bb5, also called the Spanish. The bishop troubles the knight that guards e5. Plan: castle, then prepare c3 and d4.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4'],
      say: 'Scotch Game: 3.d4 opens the centre at once. Plan: after the pawns trade, use the extra space and the open lines.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'b1c3', 'g8f6'],
      say: 'Four Knights Game: both sides bring out both knights. It is calm. Plan: develop the bishops, castle, and open the centre when ready.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'f2f4'],
      say: 'King’s Gambit: 2.f4 offers a pawn to draw Black’s e pawn away. Plan: take the centre and use the f-file. Sharp and risky for both.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'b1c3'],
      say: 'Vienna Game: 2.Nc3 guards e4 first. Plan: often f4 later, with more support than in the King’s Gambit.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: [...ITALIAN, 'f8c5', 'c2c3'],
      say: 'Play the Italian Game: e4, Nf3, Bc4, then support the centre with c3.',
      wrong: 'The order is e4, Nf3, Bc4, c3.',
    },
    {
      goal: 'line', fen: START, side: 'w',
      line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1'],
      say: 'Play the Ruy Lopez: e4, Nf3, Bb5. When Black attacks the bishop with a6, move it back to a4, then castle.',
      wrong: 'The order is e4, Nf3, Bb5, Ba4, castle.',
    },
  ],
  checks: [
    {
      question: 'Which of these openings gives up a pawn on f4?',
      choices: ['King’s Gambit', 'Ruy Lopez', 'Four Knights Game'],
      answer: 0,
      explain: 'The King’s Gambit begins 1.e4 e5 2.f4.',
    },
    {
      question: 'In the Ruy Lopez, which black piece does the bishop on b5 trouble?',
      choices: ['The knight that guards e5', 'The queen', 'The dark-squared bishop'],
      answer: 0,
      explain: 'The knight on c6 is a defender of e5.',
    },
    {
      question: 'Which square does the Italian bishop on c4 aim at?',
      choices: ['f7', 'a7', 'h6'],
      answer: 0,
      explain: 'At the start only Black’s king protects f7.',
    },
  ],
};
