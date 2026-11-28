export default {
  id: 'preparing-openings',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Preparation means getting ready for the opening positions you expect to play.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Choose a small set: one way to start as White, and one answer to 1.e4 and to 1.d4 as Black.',
      line: ['e2e4', 'c7c5'],
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Learn the idea behind each move, so you can still play well when the opponent does something else.',
      line: ['d2d4', 'd7d5', 'c2c4'],
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Keep short notes. After a game, add what surprised you.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'In tournaments, players may look up an opponent’s past games and expect their favourite openings.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'What matters most when learning an opening?',
      choices: ['Understanding the ideas', 'Memorising forty moves blindly', 'Copying one game exactly'],
      answer: 0,
      explain: 'Opponents leave the book early.',
    },
    {
      question: 'How many openings should a learner start with?',
      choices: ['A few that cover the main cases', 'As many as possible', 'None, ever'],
      answer: 0,
      explain: 'A small set learned well is more useful.',
    },
  ],
};
