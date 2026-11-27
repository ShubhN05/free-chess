const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'white-first',
  watch: [
    { fen: START, say: 'In chess today, White always makes the first move.' },
    { fen: START, say: 'After that the players take turns, one move each.', move: 'e2e4' },
    { fen: START, say: 'This is a rule people agreed on. The pieces would work just as well if Black began.' },
    { fen: START, say: 'It was not always fixed. A German chess book of 1824 even said that Black moves first.' },
    { fen: START, say: 'During the 1800s players slowly agreed that White begins. One fixed rule makes games easier to compare.' },
    {
      fen: START,
      say: 'Moving first gives White a small edge. In large collections of games, White scores about 52 to 56 points out of 100.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'Who makes the first move today?',
      choices: ['White', 'Black', 'The older player'],
      answer: 0,
      explain: 'White always begins.',
    },
    {
      question: 'Why does White move first?',
      choices: [
        'It is a rule people agreed on',
        'The white pieces move differently',
        'Black has more pieces',
      ],
      answer: 0,
      explain: 'Both sides have the same pieces. The order is an agreed rule.',
    },
    {
      question: 'What does moving first give White?',
      choices: ['A small edge', 'A sure win', 'An extra piece'],
      answer: 0,
      explain: 'The edge is real but small. Black wins many games too.',
    },
  ],
};
