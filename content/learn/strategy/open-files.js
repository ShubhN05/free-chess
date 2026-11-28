export default {
  id: 'open-files',
  watch: [
    {
      fen: '6k1/ppp1pppp/8/8/8/8/PPP1PPPP/R5K1 w - -',
      say: 'An open file has no pawns on it. It is a road for rooks.',
      marks: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'],
    },
    {
      fen: '6k1/ppp1pppp/8/8/8/8/PPP1PPPP/R5K1 w - -',
      say: 'The rook moves to the open file and looks deep into the enemy side.',
      line: ['a1d1'],
    },
    {
      fen: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - -',
      say: 'The seventh rank is where most enemy pawns still stand. A rook there is very strong.',
      line: ['d1d7'],
    },
    {
      fen: '6k1/pp1R1pp1/7p/8/8/8/PP3PPP/6K1 w - -',
      say: 'From here the rook attacks pawns from the side and keeps the king back.',
      arrows: [['d7', 'b7'], ['d7', 'f7']],
    },
    {
      fen: '6k1/ppp1ppp1/7p/8/8/8/PPPRPPPP/3R2K1 w - -',
      say: 'Two rooks on one open file, one behind the other, are even stronger.',
    },
  ],
  tries: [
    {
      goal: 'move',
      fen: '6k1/ppp1pppp/8/8/8/8/PPP1PPPP/R5K1 w - -',
      accept: ['a1d1'],
      say: 'Put your rook on the open file.',
      wrong: 'Find the file with no pawns on it.',
    },
    {
      goal: 'move',
      fen: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - -',
      accept: ['d1d7'],
      say: 'Bring your rook to the seventh rank.',
      wrong: 'Move up the board to the rank where Black’s pawns stand.',
    },
  ],
  checks: [
    {
      question: 'What is an open file?',
      choices: ['A file with no pawns on it', 'A file with no pieces on it', 'The a file'],
      answer: 0,
      explain: 'Rooks work best there.',
    },
    {
      question: 'Why is a rook strong on the seventh rank?',
      choices: ['It attacks pawns and can trap the king', 'It becomes a queen', 'It cannot be captured'],
      answer: 0,
      explain: 'Many pawns still stand there.',
      fen: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - -',
    },
  ],
};
