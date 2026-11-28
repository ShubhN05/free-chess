const RUN = '8/8/8/k7/5P2/8/8/7K w - -';
const HOLD = '4k3/8/8/4K3/4P3/8/8/8 b - -';
const KEY = '8/8/3k4/8/3K4/8/3P4/8 w - -';

export default {
  id: 'king-and-pawn',
  watch: [
    {
      fen: RUN,
      say: 'Square rule: draw a square from the pawn to its queening rank. A king outside it cannot catch up.',
      marks: ['f4', 'f8', 'b4', 'b8'],
    },
    {
      fen: RUN, line: ['f4f5', 'a5b6', 'f5f6', 'b6c7', 'f6f7', 'c7d7', 'f7f8q'],
      say: 'The black king is one step too late, and the pawn becomes a queen.',
    },
    {
      fen: HOLD, line: ['e8e7', 'e5d5', 'e7d7', 'e4e5', 'd7e7', 'e5e6'],
      say: 'With the defending king in front, the draw is held by keeping the opposition.',
    },
    {
      fen: '8/4k3/4P3/3K4/8/8/8/8 b - -', line: ['e7e8', 'd5d6', 'e8d8', 'e6e7', 'd8e8', 'd6e6'],
      say: 'Black steps straight back. In the end it is stalemate: a draw.',
    },
    {
      fen: '7k/8/6K1/7P/8/8/8/8 w - -',
      say: 'A pawn on the edge file is often only a draw when the defender reaches the corner.',
      marks: ['h8'],
    },
  ],
  tries: [
    {
      goal: 'move', fen: KEY, accept: ['d2d3', 'd4c4', 'd4e4'],
      say: 'White to move and win. Make the black king give way.',
      wrong: 'That only draws. You want Black to be the one who must move aside.',
      hint: 'A quiet pawn step, or a king step to the side, keeps control.',
    },
    {
      goal: 'move', fen: HOLD, accept: ['e8e7'],
      say: 'You are Black. Find the only drawing move.',
      wrong: 'Your king belongs right in front of the pawn’s path.',
    },
  ],
  checks: [
    {
      question: 'The defending king is outside the pawn’s square and it is the pawn’s turn. What happens?',
      choices: ['The pawn queens', 'The king catches it', 'It is a draw by rule'],
      answer: 0,
      explain: 'The king is too far away to arrive in time.',
      fen: RUN,
    },
    {
      question: 'Which pawn is the hardest to win with?',
      choices: ['A pawn on the a or h file', 'A pawn on the e file', 'A pawn on the d file'],
      answer: 0,
      explain: 'The defender can hide in the corner.',
    },
  ],
};
