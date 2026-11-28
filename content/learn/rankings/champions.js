export default {
  id: 'champions',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Steinitz was the first official world champion, in 1886. Later ones include Lasker, Fischer, Kasparov, Anand and Carlsen.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Vera Menchik became the first women’s champion in 1927. In 2024 India’s Gukesh Dommaraju became champion at 18.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'The Opera Game, Paris 1858: Paul Morphy plays the Duke of Brunswick and Count Isouard, and develops fast.',
      line: ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'c8g4', 'd4e5', 'g4f3', 'd1f3', 'd6e5', 'f1c4', 'g8f6', 'f3b3', 'd8e7', 'b1c3', 'c7c6', 'c1g5', 'b7b5'],
    },
    {
      fen: 'rn2kb1r/p3qppp/2p2n2/1p2p1B1/2B1P3/1QN5/PPP2PPP/R3K2R w KQkq b6',
      say: 'Morphy gives up material to open lines to the black king.',
      line: ['c3b5', 'c6b5', 'c4b5', 'b8d7', 'e1c1', 'a8d8', 'd1d7', 'd8d7', 'h1d1', 'e7e6', 'b5d7', 'f6d7'],
    },
    {
      fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k -',
      say: 'Morphy gives up his queen, and the rook gives mate.',
      line: ['b3b8', 'd7b8', 'd1d8'],
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'The Immortal Game, London 1851: Adolf Anderssen against Lionel Kieseritzky. White lets a bishop go.',
      line: ['e2e4', 'e7e5', 'f2f4', 'e5f4', 'f1c4', 'd8h4', 'e1f1', 'b7b5', 'c4b5', 'g8f6', 'g1f3', 'h4h6', 'd2d3', 'f6h5', 'f3h4', 'h6g5', 'h4f5', 'c7c6', 'g2g4', 'h5f6', 'h1g1', 'c6b5'],
    },
    {
      fen: 'rnb1kb1r/p2p1ppp/5n2/1p3Nq1/4PpP1/3P4/PPP4P/RNBQ1KR1 w kq -',
      say: 'Anderssen attacks on, and lets Black take both rooks.',
      line: ['h2h4', 'g5g6', 'h4h5', 'g6g5', 'd1f3', 'f6g8', 'c1f4', 'g5f6', 'b1c3', 'f8c5', 'c3d5', 'f6b2', 'f4d6', 'c5g1', 'e4e5', 'b2a1'],
    },
    {
      fen: 'rnb1k1nr/p2p1ppp/3B4/1p1NPN1P/6P1/3P1Q2/P1P5/q4Kb1 w kq -',
      say: 'Last of all the queen is given up, and a bishop gives mate.',
      line: ['f1e2', 'b8a6', 'f5g7', 'e8d8', 'f3f6', 'g8f6', 'd6e7'],
    },
  ],
  tries: [
    {
      goal: 'line',
      fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k -',
      side: 'w',
      line: ['b3b8', 'd7b8', 'd1d8'],
      say: 'You are Morphy. Finish the Opera Game: offer the queen, then give mate.',
      wrong: 'Start with the queen check on b8.',
    },
  ],
  checks: [
    {
      question: 'Who was the first official world chess champion?',
      choices: ['Wilhelm Steinitz', 'Paul Morphy', 'Viswanathan Anand'],
      answer: 0,
      explain: 'Steinitz won the 1886 match.',
    },
    {
      question: 'Who was the first women’s world champion?',
      choices: ['Vera Menchik', 'Ju Wenjun', 'Emanuel Lasker'],
      answer: 0,
      explain: 'She won the title in London in 1927.',
    },
  ],
};
