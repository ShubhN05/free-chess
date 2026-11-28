const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const ATTACK = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq -';

export default {
  id: 'quick-mates',
  watch: [
    {
      fen: START,
      say: 'Fool’s mate is the quickest mate of all. White opens the way to its own king.',
      line: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
    },
    {
      fen: START,
      say: 'Scholar’s mate: the queen and bishop both aim at f7, which only the king protects.',
      line: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'],
    },
    {
      fen: ATTACK,
      say: 'Black can stop it. A pawn to g6 chases the queen away.',
      line: ['g7g6'],
      marks: ['f7'],
    },
    {
      fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq -',
      say: 'If the queen aims at f7 again, a knight steps in the way and develops too.',
      line: ['h5f3', 'g8f6'],
    },
    {
      fen: ATTACK,
      say: 'Do not count on these mates. Against good replies the early queen only gets chased.',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq -', moves: 1,
      say: 'You are Black. White has weakened its king. Give checkmate.',
      wrong: 'Not mate. Look at the open diagonal to White’s king.',
    },
    {
      goal: 'mate', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq -', moves: 1,
      say: 'Black forgot the threat. Give checkmate.',
      wrong: 'Not mate. Two of your pieces aim at the same pawn.',
    },
    {
      goal: 'move', fen: ATTACK, defend: true,
      accept: ['g7g6', 'd8e7', 'd8f6', 'g8h6'],
      say: 'White threatens Qxf7 mate. Stop it without giving anything away.',
      wrong: 'That either allows the mate or gives something away. Guard f7 or chase the queen.',
      hint: 'A pawn can attack the queen.',
    },
  ],
  checks: [
    {
      question: 'Which square do Scholar’s mate attacks aim at against Black?',
      choices: ['f7', 'a7', 'd5'],
      answer: 0,
      explain: 'At the start only the king protects f7.',
    },
    {
      question: 'What allows Fool’s mate?',
      choices: [
        'Moving the f and g pawns early and opening the king',
        'Developing both knights',
        'Castling early',
      ],
      answer: 0,
      explain: 'Those pawn moves open a diagonal straight to the king.',
    },
  ],
};
