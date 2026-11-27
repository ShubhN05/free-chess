const KNIGHT = '8/8/8/8/3N4/8/8/8 w - -';

export default {
  id: 'knight',
  watch: [
    {
      fen: KNIGHT,
      say: 'The knight moves in an L shape: two squares one way, then one square to the side.',
      marks: ['c2', 'e2', 'b3', 'f3', 'b5', 'f5', 'c6', 'e6'],
    },
    {
      fen: KNIGHT,
      say: 'Two to the right and one up takes it from d4 to f5.',
      arrows: [['d4', 'f4'], ['f4', 'f5']],
      move: 'd4f5',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'The knight can jump over pieces, so it can leave its starting square at once.',
      move: 'b1c3',
    },
    {
      fen: '8/8/2PPP3/2PNP3/2PPP3/8/8/8 w - -',
      say: 'Even with pawns all around, this knight can still get out.',
      marks: ['b4', 'f4', 'b6', 'f6', 'c3', 'e3', 'c7', 'e7'],
    },
    {
      fen: KNIGHT,
      say: 'Every knight move ends on the other colour: from a dark square to a light one, and back.',
    },
  ],
  tries: [
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/1N6 w - -', piece: 'b1', stars: ['c3', 'd5'],
      say: 'Hop to both stars.',
    },
    {
      goal: 'stars', fen: '8/8/8/8/8/8/8/6N1 w - -', piece: 'g1', stars: ['f3', 'e5', 'f7'],
      say: 'Collect three stars with your knight.',
    },
    {
      goal: 'move', fen: '4k3/8/8/3q4/8/4N3/8/4K3 w - -', accept: ['e3d5'],
      say: 'Your knight can capture the black queen. Find the move.',
      hint: 'Count two squares up and one to the left.',
    },
  ],
  checks: [
    {
      question: 'Which piece can jump over other pieces?',
      choices: ['The knight', 'The bishop', 'The queen'],
      answer: 0,
      explain: 'Only the knight jumps.',
    },
    {
      question: 'A knight stands on a light square. Where is it after one move?',
      choices: ['On a dark square', 'On a light square', 'It can be either'],
      answer: 0,
      explain: 'A knight changes colour with every move.',
    },
  ],
};
