const SMOTHER = '5r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - -';
const ANASTASIA = '5r1k/4Nppp/8/8/8/4R3/5PPQ/6K1 w - -';

export default {
  id: 'sacrifices',
  watch: [
    {
      fen: SMOTHER,
      say: 'A sacrifice gives up material for something better, such as mate or a bigger gain.',
    },
    {
      fen: SMOTHER, line: ['c4g8', 'f8g8'],
      say: 'White offers the queen. The king may not take, because the knight guards g8.',
    },
    {
      fen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - -', line: ['h6f7'],
      say: 'The king is now boxed in by its own pieces, and the knight gives smothered mate.',
    },
    {
      fen: SMOTHER,
      say: 'Before you sacrifice, calculate every reply. A sacrifice that does not work is just a loss.',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: SMOTHER, moves: 2,
      say: 'Sacrifice to mate in two moves.',
      wrong: 'Try the most forcing check, even if it gives away your queen.',
      wrongLater: 'The king is shut in. Which knight check finishes it?',
    },
    {
      goal: 'mate', fen: ANASTASIA, moves: 2,
      say: 'Open the h-file with a sacrifice and mate in two moves.',
      wrong: 'Look at the pawn on h7 and your queen.',
      wrongLater: 'Now bring the rook to the open file.',
    },
  ],
  checks: [
    {
      question: 'What is a sacrifice?',
      choices: ['Giving up material to gain something more important', 'Losing a piece by mistake', 'Agreeing to a draw'],
      answer: 0,
      explain: 'The gain may be mate, material later or a strong attack.',
    },
    {
      question: 'Which replies must you check before sacrificing?',
      choices: ['Every reasonable one, including declining it', 'Only the capture', 'None, sacrifices always work'],
      answer: 0,
      explain: 'Your opponent does not have to do what you hope.',
    },
  ],
};
