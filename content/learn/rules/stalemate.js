const STUCK = '7k/5Q2/6K1/8/8/8/8/8 b - -';
const CHOICE = '7k/8/6K1/8/8/8/5Q2/8 w - -';

export default {
  id: 'stalemate',
  watch: [
    {
      fen: STUCK,
      say: 'Black is to move. The king is not in check, but every square around it is covered.',
      marks: ['g8', 'g7', 'h7'],
    },
    {
      fen: STUCK,
      say: 'No legal move and no check: this is stalemate. The game is a draw, even though White is far ahead.',
    },
    { fen: CHOICE, say: 'This is how a win gets thrown away: one careless queen move.', move: 'f2f7' },
    { fen: CHOICE, say: 'This move is much better. It gives check, and it is mate.', move: 'f2f8' },
    {
      fen: CHOICE,
      say: 'When you are winning, ask before each move: will my opponent still have a move, or is it mate?',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: CHOICE, moves: 1,
      say: 'Give checkmate. Be careful: one queen move gives stalemate.',
      wrong: 'Not mate. Look for a check that leaves the king no square.',
    },
    {
      goal: 'mate', fen: 'k7/8/2K5/8/8/8/8/1Q6 w - -', moves: 1,
      say: 'Mate in one. Do not leave the black king stuck without a check.',
      wrong: 'Not mate. Look for a check that the king cannot escape.',
    },
  ],
  checks: [
    {
      question: 'What is stalemate?',
      choices: [
        'The player to move has no legal move and is not in check',
        'The king is attacked and cannot escape',
        'Both players have only a king',
      ],
      answer: 0,
      explain: 'No move, but no check.',
    },
    {
      question: 'What is the result of a stalemate?',
      choices: ['A draw', 'The stuck player loses', 'The stuck player skips a turn'],
      answer: 0,
      explain: 'Stalemate is always a draw.',
    },
  ],
};
