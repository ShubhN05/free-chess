export default {
  id: 'studying-games',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Your own games are your best teacher. Write the moves down, or keep the game record.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Soon after the game, note what you were thinking at the important moments.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'First look through it yourself. Find where the game turned, before asking a computer.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Then check with a stronger player or a chess program, and compare it with your own ideas.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'End with one lesson to practise. A habit fixed is worth more than many moves memorised.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'What should you do before using a computer to check a game?',
      choices: ['Look for the turning points yourself', 'Delete the game', 'Play another game at once'],
      answer: 0,
      explain: 'Your own search trains your judgement.',
    },
    {
      question: 'Which games teach the most?',
      choices: ['Often the ones you lost', 'Only the ones you won', 'None of your own'],
      answer: 0,
      explain: 'A loss shows clearly what to work on.',
    },
  ],
};
