const START = '8/1K6/8/8/8/8/3pk3/6Q1 w - -';
const TRICK = '8/8/8/8/8/1Q6/2p5/1k4K1 b - -';

export default {
  id: 'queen-endings',
  watch: [
    {
      fen: START,
      say: 'Queen against a pawn about to queen. The plan: check until the king must step in front of its pawn.',
    },
    {
      fen: START, line: ['g1g4', 'e2e1', 'g4e4', 'e1f2'],
      say: 'Checks bring the queen closer, step by step.',
    },
    {
      fen: '8/1K6/8/8/4Q3/8/3p1k2/8 w - -', line: ['e4d3', 'f2e1', 'd3e3', 'e1d1'],
      say: 'After these moves Black’s king stands in front of the pawn, so the pawn cannot move.',
      marks: ['d1', 'd2'],
    },
    {
      fen: '8/1K6/8/8/8/4Q3/3p4/3k4 w - -', line: ['b7c6'],
      say: 'That free move brings your king one step closer. Repeat until it arrives.',
    },
    {
      fen: TRICK, line: ['b1a1'],
      say: 'With a bishop or edge pawn there is a trick: the king hides in the corner. Taking c2 is stalemate.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: START, accept: ['g1g4', 'g1g2', 'g1h2'],
      say: 'White to move and win. Make the first move that holds the pawn back.',
      wrong: 'That fails: the pawn queens, or the king takes your queen. Check from a safe square.',
      hint: 'A check on g4 is a good start.',
    },
    {
      goal: 'move', fen: TRICK, accept: ['b1a1'],
      say: 'You are Black and in check. Only one move saves the draw.',
      wrong: 'Think about stalemate: where can your king go so that taking the pawn stops the game?',
    },
  ],
  checks: [
    {
      question: 'Why force the enemy king in front of its pawn?',
      choices: [
        'It gives your own king a free move to come closer',
        'It wins the pawn by the rules',
        'It ends the game at once',
      ],
      answer: 0,
      explain: 'Each free move brings your king nearer, until the pawn falls or mate comes.',
    },
    {
      question: 'Which pawns can often draw against a queen when one step from queening?',
      choices: ['Edge pawns and bishop pawns', 'Only the two centre pawns', 'No pawn ever can'],
      answer: 0,
      explain: 'Stalemate tricks save them, if the other king is far away.',
    },
  ],
};
