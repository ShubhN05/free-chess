export default {
  id: 'two-rooks',
  watch: [
    {
      fen: '8/8/8/3k4/8/8/7R/K5R1 w - -',
      say: 'Two rooks can mate a lone king by themselves. This ladder method is easy to learn, though not always the quickest.',
    },
    {
      fen: '8/8/8/3k4/8/8/7R/K5R1 w - -',
      say: 'One rook closes a rank, so the black king cannot cross back over it.',
      line: ['h2h4'],
      arrows: [['h4', 'a4']],
    },
    {
      fen: '8/8/8/3k4/7R/8/8/K5R1 b - -',
      say: 'The king steps aside. The other rook checks on the next rank and pushes it up.',
      line: ['d5c5', 'g1g5'],
    },
    {
      fen: '8/8/8/2k3R1/7R/8/8/K7 b - -',
      say: 'The rooks take turns, one rank at a time, like climbing a ladder.',
      line: ['c5d6', 'h4h6', 'd6e7', 'g5g7'],
    },
    {
      fen: '8/4k1R1/7R/8/8/8/8/K7 b - -',
      say: 'When the king comes close to a rook, slide that rook far away along its rank.',
      line: ['e7f8', 'g7a7'],
    },
    {
      fen: '5k2/R7/7R/8/8/8/8/K7 b - -',
      say: 'One rook holds the seventh rank. The other gives check on the eighth: checkmate.',
      line: ['f8e8', 'h6h8'],
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '7k/R7/8/8/8/8/8/1R4K1 w - -', moves: 1,
      say: 'One rook already holds the seventh rank. Give checkmate.',
      wrong: 'Not mate. Check the king on the top rank.',
    },
    {
      goal: 'mate', fen: '8/4k3/R7/8/8/8/8/1R4K1 w - -', moves: 2,
      say: 'Checkmate in two moves. Use your rooks like a ladder.',
      wrong: 'That does not force mate in time. Which rank can you check on first?',
      wrongLater: 'The first move was right. Now find the move that gives checkmate.',
    },
  ],
  checks: [
    {
      question: 'In the ladder, what does one rook do while the other gives check?',
      choices: ['It stops the king from going back', 'It waits next to your king', 'It captures pawns'],
      answer: 0,
      explain: 'One rook holds a line, the other checks on the line beside it.',
    },
    {
      question: 'The enemy king comes next to one of your rooks. What is a good idea?',
      choices: [
        'Move that rook far away along the same rank',
        'Leave it to be captured',
        'Move your king into the corner',
      ],
      answer: 0,
      explain: 'From far away the rook still holds its rank and is safe.',
    },
  ],
};
