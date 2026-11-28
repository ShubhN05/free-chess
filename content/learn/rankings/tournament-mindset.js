export default {
  id: 'tournament-mindset',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'A tournament is a series of games. One bad result does not decide everything.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Sleep, eat and drink water sensibly. A tired mind misses simple threats.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Arrive early, and read the event’s own rules about phones, draws and late arrival.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'During a game, play the position on the board, not the opponent’s rating or the last mistake.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Be polite whatever the result. Ask the arbiter, the referee, when you are unsure about a rule.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'What should you do after a loss in the middle of an event?',
      choices: [
        'Reset, rest and play the next game fresh',
        'Give up the event',
        'Think about it during the next game',
      ],
      answer: 0,
      explain: 'The next game starts level.',
    },
    {
      question: 'Who do you ask about a rule during a tournament game?',
      choices: ['The arbiter', 'A spectator', 'Your phone'],
      answer: 0,
      explain: 'Outside help and phones are not allowed.',
    },
  ],
};
