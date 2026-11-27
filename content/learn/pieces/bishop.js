const BISHOP = '8/8/8/8/3B4/8/8/8 w - -';

export default {
  id: 'bishop',
  watch: [
    {
      fen: BISHOP,
      say: 'The bishop moves along diagonals.',
      arrows: [['d4', 'a1'], ['d4', 'h8'], ['d4', 'a7'], ['d4', 'g1']],
    },
    { fen: BISHOP, say: 'It goes as many empty squares as you like.', move: 'd4g7' },
    {
      fen: '8/8/8/8/8/8/8/2B2B2 w - -',
      say: 'You start with two bishops. One stays on dark squares and one on light squares for the whole game.',
      marks: ['c1', 'f1'],
    },
    {
      fen: '8/8/5P2/8/3B4/8/8/8 w - -',
      say: 'It cannot jump. With your own pawn on f6, the bishop can go only as far as e5 that way.',
      marks: ['e5'],
    },
    {
      fen: '8/6p1/8/8/3B4/8/8/8 w - -',
      say: 'It captures by moving onto an enemy piece.',
      move: 'd4g7',
    },
  ],
  tries: [
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/2B5 w - -', piece: 'c1', stars: ['e3', 'b6'],
      say: 'Take the bishop to both stars.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/5B2 w - -', piece: 'f1', stars: ['a6', 'c8'],
      say: 'Collect the two stars with your light-squared bishop.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/4P3/8/2B5 w - -', piece: 'c1', stars: ['g5'],
      say: 'Your own pawn blocks the short road. Find another way to the star.',
      hint: 'Try a longer road along other diagonals.',
    },
  ],
  checks: [
    {
      question: 'How does a bishop move?',
      choices: ['Along diagonals', 'In straight lines', 'One square any way'],
      answer: 0,
      explain: 'A bishop only moves along diagonals.',
    },
    {
      question: 'A bishop starts on a light square. Where can it be later?',
      choices: ['Only on light squares', 'Only on dark squares', 'On any square'],
      answer: 0,
      explain: 'A diagonal never changes colour.',
    },
  ],
};
