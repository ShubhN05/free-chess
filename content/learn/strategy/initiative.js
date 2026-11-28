export default {
  id: 'initiative',
  watch: [
    {
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq -',
      say: 'You have the initiative when your moves make threats and your opponent has to answer them.',
    },
    {
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq -',
      say: 'The knight develops and attacks the queen at the same time.',
      line: ['b1c3'],
      arrows: [['c3', 'd5']],
    },
    {
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq -',
      say: 'Black must move the queen again, while White has gained a developing move.',
    },
    {
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq -',
      say: 'Such a gain of time is called a tempo.',
    },
    {
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq -',
      say: 'The initiative fades if your threats run out. Do not give up material for threats that lead nowhere.',
    },
  ],
  tries: [
    {
      goal: 'move',
      fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq -',
      accept: ['b1c3'],
      say: 'Develop a piece and attack the queen at once.',
      wrong: 'Which new piece can come out and hit the queen?',
    },
  ],
  checks: [
    {
      question: 'What is the initiative?',
      choices: [
        'Making threats the opponent must answer',
        'Moving first in every game',
        'Having more pawns',
      ],
      answer: 0,
      explain: 'The side making threats chooses what happens next.',
    },
    {
      question: 'What is a “tempo”?',
      choices: ['One move’s worth of time', 'A kind of pawn', 'A drawn game'],
      answer: 0,
      explain: 'Gaining a tempo means your opponent wastes a move.',
    },
  ],
};
