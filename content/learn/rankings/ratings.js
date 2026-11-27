const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'ratings',
  watch: [
    { fen: START, say: 'A rating is a number that shows how strong a player’s results have been.' },
    { fen: START, say: 'Your result is compared with the result expected from the two players’ ratings.' },
    { fen: START, say: 'So beating a higher-rated player raises your rating more than beating a lower-rated one.' },
    { fen: START, say: 'FIDE, the world chess federation, publishes official ratings. The lowest published one is 1400.' },
    { fen: START, say: 'A first FIDE rating needs at least 5 games against players who already have a rating.' },
    { fen: START, say: 'Chess websites have their own ratings. Their numbers cannot be compared directly with each other or with FIDE.' },
    { fen: START, say: 'A rating describes your results so far. It goes up and down as you play and learn.' },
  ],
  tries: [],
  checks: [
    {
      question: 'What does a rating show?',
      choices: ['How strong your results have been', 'How many years you have played', 'How fast you move'],
      answer: 0,
      explain: 'It is worked out from your results.',
    },
    {
      question: 'Which win raises your rating more?',
      choices: ['Beating a higher-rated player', 'Beating a lower-rated player', 'Both raise it equally'],
      answer: 0,
      explain: 'The less the win was expected, the more it counts.',
    },
    {
      question: 'Is a website rating the same as a FIDE rating?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Each system has its own players and its own numbers.',
    },
  ],
};
