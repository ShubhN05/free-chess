const BACK_RANK = '6k1/5ppp/8/8/8/8/8/R5K1 w - -';
const ESCAPE = '6k1/5p1p/8/8/8/8/8/R5K1 w - -';

export default {
  id: 'checkmate',
  watch: [
    { fen: BACK_RANK, say: 'White is to move. Black’s king is shut in behind its own pawns.' },
    {
      fen: BACK_RANK,
      say: 'The rook gives check. The king cannot move, nothing can block, and nothing can capture the rook.',
      move: 'a1a8',
    },
    {
      fen: 'R5k1/5ppp/8/8/8/8/8/6K1 b - -',
      say: 'That is checkmate. It wins the game at once.',
      arrows: [['a8', 'g8']],
    },
    {
      fen: '7k/1Q6/6K1/8/8/8/8/8 w - -',
      say: 'Pieces work together: the queen gives check, and the white king protects her.',
      move: 'b7g7',
    },
    {
      fen: ESCAPE,
      say: 'Without the g7 pawn, the same check is not mate: the king escapes to g7.',
      move: 'a1a8',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - -', moves: 1,
      say: 'Give checkmate in one move.',
      wrong: 'That is not mate. Look at the king’s own pawns.',
    },
    {
      goal: 'mate', fen: '1k6/8/1K6/8/8/8/8/7Q w - -', moves: 1,
      say: 'Your king and queen can finish the game. Mate in one.',
      wrong: 'Not mate. Find a queen check that leaves the king no square.',
    },
    {
      goal: 'mate', fen: '3k4/8/3K4/8/8/8/8/7R w - -', moves: 1,
      say: 'The kings face each other. Find mate with the rook.',
      wrong: 'Not mate yet. Give check along the top rank.',
    },
  ],
  checks: [
    {
      question: 'What is checkmate?',
      choices: [
        'A check that cannot be answered',
        'Any check',
        'A position with no pawns',
      ],
      answer: 0,
      explain: 'The king is attacked and there is no way to stop it.',
    },
    {
      fen: ESCAPE,
      question: 'If the white rook goes to a8, is it checkmate?',
      choices: ['No, the king can go to g7', 'Yes'],
      answer: 0,
      explain: 'With a free square to run to, it is only check.',
    },
  ],
};
