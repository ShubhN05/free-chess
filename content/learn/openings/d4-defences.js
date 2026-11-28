const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const INDIAN = ['d2d4', 'g8f6', 'c2c4'];

export default {
  id: 'd4-defences',
  watch: [
    { fen: START, say: 'Against 1.d4, Black can hold the centre with a pawn, or let White take it and attack it later.' },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4', 'e7e6'],
      say: 'Queen’s Gambit Declined: e6 supports d5. Plan: develop calmly, castle, then free your pieces with c5 or e5.',
    },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4', 'd5c4'],
      say: 'Queen’s Gambit Accepted: Black takes the pawn and lets White win it back. Plan: develop easily and hit the centre with c5.',
    },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4', 'c7c6'],
      say: 'Slav Defence: c6 supports d5 without shutting in the light bishop. Plan: bring that bishop out, then play e6.',
    },
    {
      fen: START, line: [...INDIAN, 'g7g6', 'b1c3', 'f8g7'],
      say: 'King’s Indian Defence: Black lets White build a centre. Plan: castle, then attack it with e5 or c5.',
    },
    {
      fen: START, line: [...INDIAN, 'g7g6', 'b1c3', 'd7d5'],
      say: 'Grünfeld Defence: d5 challenges at once. Plan: let White take a big centre, then press it with a bishop on g7 and c5.',
    },
    {
      fen: START, line: [...INDIAN, 'e7e6', 'b1c3', 'f8b4'],
      say: 'Nimzo-Indian Defence: the bishop pins the knight and fights for e4. Plan: often take on c3 to spoil White’s pawn shape.',
    },
    {
      fen: START, line: [...INDIAN, 'e7e6', 'g1f3', 'b7b6'],
      say: 'Queen’s Indian Defence: b6 prepares the bishop for b7 or a6. Plan: watch the e4 square and keep a flexible position.',
    },
    {
      fen: START, line: [...INDIAN, 'c7c5', 'd4d5'],
      say: 'Benoni Defence: c5 challenges d4, and after d5 the game is uneven. Plan: bishop to g7 and pawns forward on the queenside.',
    },
    {
      fen: START, line: [...INDIAN, 'c7c5', 'd4d5', 'b7b5'],
      say: 'Benko Gambit: Black offers a pawn on b5. Plan: long pressure along the a and b files.',
    },
    {
      fen: START, line: ['d2d4', 'f7f5'],
      say: 'Dutch Defence: the f pawn fights for e4 from the first move. Plan: play on the kingside, while watching your own king.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'b', line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6'],
      say: 'Play the Queen’s Gambit Declined as Black: d5, e6, then the knight to f6.',
      wrong: 'The order is d5, e6, Nf6.',
    },
    {
      goal: 'line', fen: START, side: 'b', line: [...INDIAN, 'g7g6', 'b1c3', 'f8g7'],
      say: 'Play the King’s Indian as Black: knight to f6, g6, then bishop to g7.',
      wrong: 'The order is Nf6, g6, Bg7.',
    },
  ],
  checks: [
    {
      question: 'In which defence does Black take the pawn on c4?',
      choices: ['Queen’s Gambit Accepted', 'Slav Defence', 'Dutch Defence'],
      answer: 0,
      explain: 'Accepted means the offered pawn is taken.',
    },
    {
      question: 'What does the bishop on b4 do in the Nimzo-Indian?',
      choices: ['It pins the knight on c3', 'It attacks the king', 'It defends d5'],
      answer: 0,
      explain: 'The pinned knight cannot help White play e4.',
    },
    {
      question: 'Which defence starts 1.d4 f5?',
      choices: ['Dutch Defence', 'Benoni Defence', 'Grünfeld Defence'],
      answer: 0,
      explain: 'The Dutch fights for e4 with the f pawn.',
    },
  ],
};
