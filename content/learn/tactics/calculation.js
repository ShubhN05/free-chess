const COUNT = '3r2k1/5pp1/7p/3n4/8/1B6/5PPP/3R2K1 w - -';
const QUIET = '6k1/5p1p/6pB/3p4/8/5Q2/6PP/6K1 w - -';

export default {
  id: 'calculation',
  watch: [
    {
      fen: COUNT,
      say: 'Calculating means seeing the moves ahead. Look at checks first, then captures, then threats.',
    },
    {
      fen: COUNT,
      say: 'Count the pieces: two white pieces attack this knight and only one black piece defends it.',
      arrows: [['b3', 'd5'], ['d1', 'd5'], ['d8', 'd5']],
    },
    {
      fen: COUNT, line: ['b3d5'],
      say: 'Capture with the cheaper piece first. Taking back would lose the rook to Rxd5, so White is a knight ahead.',
    },
    {
      fen: QUIET, line: ['f3f6'],
      say: 'The strongest move is not always a capture. This quiet move threatens mate on g7.',
      arrows: [['f6', 'g7']],
    },
    {
      fen: QUIET,
      say: 'Pick two or three candidate moves, follow each to a quiet position, then compare.',
    },
  ],
  tries: [
    {
      goal: 'tap', fen: COUNT, squares: ['b3', 'd1'],
      say: 'Tap every white piece that attacks the knight on d5.',
      wrong: 'Follow the lines: which white pieces could move to d5?',
    },
    {
      goal: 'mate', fen: QUIET, moves: 2,
      say: 'Find mate in two moves. The first move need not be a check.',
      wrong: 'Look for a threat that Black has no way to stop.',
      wrongLater: 'Now find the check that ends the game.',
    },
  ],
  checks: [
    {
      question: 'Which moves should you look at first?',
      choices: ['Checks, captures and threats', 'Pawn moves on the edge', 'King moves'],
      answer: 0,
      explain: 'They force replies, so they are easiest to follow.',
    },
    {
      question: 'When can you stop calculating a line?',
      choices: ['When the position is quiet and you can judge it', 'After exactly one move', 'As soon as you win a pawn'],
      answer: 0,
      explain: 'Stopping in the middle of captures gives the wrong answer.',
    },
  ],
};
