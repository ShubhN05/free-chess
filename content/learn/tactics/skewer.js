const ROOK = '8/8/8/3k2q1/8/8/8/R3K3 w - -';

export default {
  id: 'skewer',
  watch: [
    {
      fen: ROOK,
      say: 'A skewer is a pin turned around: the more valuable piece stands in front and has to move.',
    },
    {
      fen: ROOK, line: ['a1a5'],
      say: 'The rook checks along the rank. Behind the king stands the queen.',
      arrows: [['a5', 'g5']],
    },
    {
      fen: '8/8/8/R2k2q1/8/8/8/4K3 b - -', line: ['d5e6', 'a5g5'],
      say: 'The king steps aside and the rook takes the queen behind it.',
    },
    {
      fen: '1r6/8/3k4/8/8/8/8/4B1K1 w - -', line: ['e1g3', 'd6d5', 'g3b8'],
      say: 'Bishops skewer along diagonals: check the king, then take the rook behind it.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: '4q3/8/8/8/4k3/8/8/R5K1 w - -', side: 'w',
      line: ['a1e1', 'e4d5', 'e1e8'],
      say: 'Skewer the king with your rook and win the queen.',
      wrong: 'Check the king along the line that has the queen behind it.',
    },
    {
      goal: 'line', fen: '6r1/8/4k3/8/8/8/8/K4B2 w - -', side: 'w',
      line: ['f1c4', 'e6d6', 'c4g8'],
      say: 'Now skewer with your bishop and win the rook.',
      wrong: 'Check the king along the diagonal that leads to the rook.',
    },
  ],
  checks: [
    {
      question: 'In a skewer, which piece stands in front?',
      choices: ['The more valuable one', 'The less valuable one', 'Always a pawn'],
      answer: 0,
      explain: 'It must move, and the piece behind it is taken.',
    },
    {
      question: 'What should you check before giving a skewer?',
      choices: ['That your checking piece cannot simply be taken', 'That it is move twenty', 'That both queens are gone'],
      answer: 0,
      explain: 'If the king or another piece can take your checking piece, the skewer fails.',
    },
  ],
};
