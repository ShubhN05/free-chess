const START = '8/8/8/4k3/8/8/8/1Q4K1 w - -';

export default {
  id: 'queen-mate',
  watch: [
    {
      fen: START,
      say: 'A queen and king can mate a lone king. These moves teach a safe method; they are not always the quickest.',
    },
    {
      fen: START,
      say: 'Put the queen a knight’s jump away from the enemy king. This takes many squares from it.',
      line: ['b1d3'],
      arrows: [['d3', 'e5']],
    },
    {
      fen: '8/8/8/4k3/8/3Q4/8/6K1 b - -',
      say: 'Copy the king: after each of its moves, keep the queen a knight’s jump away.',
      line: ['e5f4', 'd3e2', 'f4g5', 'e2f3'],
    },
    {
      fen: '8/8/8/6k1/8/5Q2/8/6K1 b - -',
      say: 'Here the king gives way. The queen keeps following, and its room shrinks until it is on the edge.',
      line: ['g5h4', 'f3g2', 'h4h5', 'g2g3', 'h5h6', 'g3g4', 'h6h7', 'g4g5'],
    },
    {
      fen: '8/7k/8/6Q1/8/8/8/6K1 b - -',
      say: 'The queen now shuts it onto the h-file. Leave her there and bring your own king closer.',
      line: ['h7h8', 'g1f2', 'h8h7', 'f2e3', 'h7h8', 'e3e4'],
    },
    {
      fen: '7k/8/8/6Q1/4K3/8/8/8 b - -',
      say: 'The king arrives to protect the queen, and she gives checkmate.',
      line: ['h8h7', 'e4f5', 'h7h8', 'f5f6', 'h8h7', 'g5g7'],
    },
    {
      fen: '7k/8/6Q1/8/8/8/8/6K1 b - -',
      say: 'Beware: here Black has no move and is not in check. That is stalemate, only a draw.',
      marks: ['g8', 'g7', 'h7'],
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '7k/8/5K2/6Q1/8/8/8/8 w - -', moves: 1,
      say: 'Your king is close. Give checkmate.',
      wrong: 'Not mate. Put the queen next to the king, protected by yours.',
    },
    {
      goal: 'mate', fen: '7k/8/8/5KQ1/8/8/8/8 w - -', moves: 2,
      say: 'Checkmate in two moves. Bring your king first.',
      wrong: 'That does not force mate in time. Which king move keeps the black king trapped?',
      wrongLater: 'The first move was right. Now find the move that gives checkmate.',
    },
  ],
  checks: [
    {
      fen: START,
      question: 'Where is a good place for the queen while you push the king back?',
      choices: ['A knight’s jump from the enemy king', 'Next to the enemy king', 'In your own corner'],
      answer: 0,
      explain: 'From there she takes squares away and cannot be captured.',
    },
    {
      question: 'Why must you take care when the enemy king is in the corner?',
      choices: ['It is easy to stalemate it', 'The queen cannot move there', 'The game ends by itself'],
      answer: 0,
      explain: 'If it has no move and is not in check, the game is drawn.',
    },
  ],
};
