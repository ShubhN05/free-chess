const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const QUEEN = '8/8/8/8/3Q4/8/8/8 w - -';

export default {
  id: 'history',
  watch: [
    { fen: START, say: 'Chess is very old. Its earliest known ancestor is chaturanga, played in India around the 6th century.' },
    { fen: START, say: 'Chaturanga showed an army in four parts: foot soldiers, horses, elephants and chariots.' },
    {
      fen: START,
      say: 'Those became today’s pawns, knights, bishops and rooks.',
      marks: ['a1', 'b1', 'c1', 'a2'],
    },
    { fen: START, say: 'The game travelled to Persia, then across the Islamic world, and on to Europe.' },
    {
      fen: QUEEN,
      say: 'In Europe, in the late 1400s, the queen and the bishop got their long moves. The game became much faster.',
      arrows: [['d4', 'd8'], ['d4', 'h8'], ['d4', 'a4']],
    },
    { fen: START, say: 'In 1886 Wilhelm Steinitz beat Johannes Zukertort in the first official world championship match.' },
    { fen: START, say: 'FIDE, the world chess federation, was founded in Paris in 1924.' },
  ],
  tries: [],
  checks: [
    {
      question: 'Where was chaturanga played?',
      choices: ['India', 'England', 'Brazil'],
      answer: 0,
      explain: 'Chaturanga is the Indian ancestor of chess.',
    },
    {
      question: 'What changed in Europe in the late 1400s?',
      choices: [
        'The queen and bishop got their long moves',
        'The board became bigger',
        'The knights were added',
      ],
      answer: 0,
      explain: 'The new long moves made the game much faster.',
    },
    {
      question: 'Who won the first official world championship match, in 1886?',
      choices: ['Wilhelm Steinitz', 'Johannes Zukertort', 'Emanuel Lasker'],
      answer: 0,
      explain: 'Steinitz beat Zukertort.',
    },
  ],
};
