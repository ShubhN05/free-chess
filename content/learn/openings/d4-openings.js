const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'd4-openings',
  watch: [
    { fen: START, say: 'Openings with 1.d4 often grow more slowly than 1.e4 openings, with long plans.' },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4'],
      say: 'Queen’s Gambit: 1.d4 d5 2.c4 offers a pawn to draw Black’s d pawn away. Plan: build a strong centre and use the c-file.',
    },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4', 'd5c4', 'e2e3', 'g8f6', 'f1c4'],
      say: 'Black usually cannot keep the pawn. Here White’s bishop simply takes it back.',
    },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c1f4'],
      say: 'London System: the bishop comes to f4 early. Plan: a safe setup that works against most replies: e3, Nf3, c3 and Bd3.',
    },
    {
      fen: START,
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'e7e6', 'g1f3', 'c7c5', 'c2c3'],
      say: 'A usual London position: White’s pawns hold the centre and the bishop is already outside them.',
    },
    {
      fen: START, line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3'],
      say: 'Catalan Opening: d4 and c4 with g3. Plan: the bishop goes to g2 and presses along the long diagonal.',
    },
    {
      fen: START, line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g2g3', 'd7d5', 'f1g2'],
      say: 'From g2 the bishop looks all the way toward Black’s queenside.',
      arrows: [['g2', 'd5']],
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3'],
      say: 'Play the Queen’s Gambit: d4, c4, then the knight to c3.',
      wrong: 'The order is d4, c4, Nc3.',
    },
    {
      goal: 'line', fen: START, side: 'w', line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3'],
      say: 'Play the London System: d4, bishop to f4, then e3.',
      wrong: 'The order is d4, Bf4, e3. The bishop comes out before the e pawn.',
    },
  ],
  checks: [
    {
      question: 'Which moves begin the Queen’s Gambit?',
      choices: ['1.d4 d5 2.c4', '1.e4 e5 2.f4', '1.d4 d5 2.Bf4'],
      answer: 0,
      explain: '2.Bf4 is the London System.',
    },
    {
      question: 'In the London System, why does the bishop go out before e3?',
      choices: ['So the pawn on e3 does not shut it in', 'So the king can castle long', 'To win a pawn at once'],
      answer: 0,
      explain: 'After e3 the bishop could no longer reach f4.',
    },
  ],
};
