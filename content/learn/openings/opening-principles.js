const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'opening-principles',
  watch: [
    {
      fen: START,
      say: 'The opening is the first part of a game. Aim to fight for the centre, bring your pieces out and make your king safe.',
    },
    {
      fen: START,
      say: 'Put a pawn in the centre. It takes space and opens lines for your queen and a bishop.',
      line: ['e2e4', 'e7e5'],
    },
    {
      fen: START,
      say: 'Develop your knights and bishops: move them off the back rank to squares where they do something.',
      line: ['e2e4', 'e7e5', 'g1f3', 'b8c6'],
    },
    {
      fen: START,
      say: 'Castle early. Your king goes to safety and your rook joins the game.',
      line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'],
    },
    {
      fen: START,
      say: 'Usually keep the queen back at first. Here Black develops pieces while chasing her away.',
      line: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g7g6', 'h5f3', 'g8f6'],
    },
    {
      fen: START,
      say: 'Try not to move one piece twice while others are still at home.',
    },
    {
      fen: START,
      say: 'These are guides, not laws. Before every move, look at what your opponent is threatening.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w',
      line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'],
      say: 'Play a good start: pawn to e4, knight to f3, bishop to c4, then castle.',
      wrong: 'Follow the order: pawn, knight, bishop, then castle.',
    },
    {
      goal: 'line', fen: START, side: 'b',
      line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'],
      say: 'You are Black. Answer with e5, then bring out both knights, first to c6.',
      wrong: 'First the e pawn, then the knight to c6, then the knight to f6.',
    },
  ],
  checks: [
    {
      question: 'Which of these is a good aim in the opening?',
      choices: ['Develop your knights and bishops', 'Move only the edge pawns', 'Bring the king to the centre'],
      answer: 0,
      explain: 'Pieces at home cannot help you.',
    },
    {
      question: 'Why is early castling useful?',
      choices: ['It protects the king and brings out a rook', 'It wins a pawn', 'It stops the queen moving'],
      answer: 0,
      explain: 'One move does two jobs.',
    },
    {
      question: 'Why is it often bad to bring the queen out very early?',
      choices: ['Smaller pieces can chase her and gain time', 'She cannot move back', 'It is against the rules'],
      answer: 0,
      explain: 'Each time she runs, your opponent develops.',
    },
  ],
};
