export default {
  id: 'mate-patterns',
  watch: [
    {
      fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - -',
      say: 'Smothered mate: the king is boxed in by its own pieces, and a knight gives check.',
      line: ['g5f7'],
    },
    {
      fen: '7k/R7/5N2/8/8/8/8/6K1 w - -',
      say: 'Arabian mate: a rook next to the king, protected by a knight that also covers its escape.',
      line: ['a7h7'],
    },
    {
      fen: '5r2/4Nppk/8/8/8/3R4/8/6K1 w - -',
      say: 'Anastasia’s mate: a knight takes two squares away, and a rook checks down the edge file.',
      line: ['d3h3'],
    },
    {
      fen: '2kr4/3p4/8/8/5B2/8/8/5B1K w - -',
      say: 'Boden’s mate: two bishops cross their diagonals around a king shut in by its own pieces.',
      line: ['f1a6'],
    },
    {
      fen: '3rkr2/8/8/8/8/8/Q7/6K1 w - -',
      say: 'Epaulette mate: the king’s own rooks sit on both its shoulders, and the queen checks in front.',
      line: ['a2e6'],
    },
  ],
  tries: [
    {
      goal: 'mate', fen: 'kr6/pp6/8/1N6/8/8/8/6K1 w - -', moves: 1,
      say: 'The black king is boxed in. Find the smothered mate.',
      wrong: 'Not mate. Which piece can jump in and give check?',
    },
    {
      goal: 'mate', fen: 'k7/7R/2N5/8/8/8/8/6K1 w - -', moves: 1,
      say: 'Your knight and rook are ready. Find the Arabian mate.',
      wrong: 'Not mate. Bring the rook next to the king.',
    },
    {
      goal: 'mate', fen: '3rkr2/8/8/8/8/7Q/8/6K1 w - -', moves: 1,
      say: 'The rooks block their own king. Find checkmate with the queen.',
      wrong: 'Not mate. Which check covers all the squares in front of the king?',
    },
  ],
  checks: [
    {
      question: 'Which piece gives the check in a smothered mate?',
      choices: ['A knight', 'A rook', 'A bishop'],
      answer: 0,
      explain: 'Only a knight can check a king that is completely surrounded.',
    },
    {
      question: 'What do these patterns often have in common?',
      choices: [
        'The king’s own pieces or the edge take squares from it',
        'They need both queens',
        'They happen only in the opening',
      ],
      answer: 0,
      explain: 'Fewer escape squares means one check can be enough.',
    },
  ],
};
