const START = '6k1/5ppp/8/8/8/8/5PPP/3rRRK1 w - -';

export default {
  id: 'in-between-move',
  watch: [
    {
      fen: START,
      say: 'Black’s rook has just taken a white piece on d1. Taking back seems automatic.',
      marks: ['d1'],
    },
    {
      fen: START, line: ['e1d1'],
      say: 'Taking back wins the rook. That is good, but is there something even stronger first?',
    },
    {
      fen: START, line: ['e1e8'],
      say: 'There is: a check on e8, and it is mate. A move played before taking back is an in-between move.',
    },
    {
      fen: START,
      say: 'Chess players also use the German word “Zwischenzug”. Look at checks before you recapture.',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: START, moves: 1,
      say: 'Black has just captured on d1. Do not take back: find something better.',
      wrong: 'Is there a check that ends the game?',
    },
    {
      goal: 'mate', fen: '6k1/5ppp/8/8/8/2Q5/5PPP/1r3RK1 w - -', moves: 1,
      say: 'Black’s rook has just captured on b1. Find the in-between mate.',
      wrong: 'Look at your queen and Black’s back rank.',
    },
  ],
  checks: [
    {
      question: 'What is an in-between move?',
      choices: [
        'A strong move played before the expected reply, such as taking back',
        'A move to the centre of the board',
        'A move that repeats the position',
      ],
      answer: 0,
      explain: 'It is often a check or a bigger threat.',
    },
    {
      question: 'When should you look for one?',
      choices: ['Every time a recapture seems automatic', 'Only in the first ten moves', 'Only when you are losing'],
      answer: 0,
      explain: 'Your opponent may have counted on you taking back at once.',
    },
  ],
};
