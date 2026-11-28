const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'repertoire',
  watch: [
    { fen: START, say: 'The openings you choose to play are called your repertoire. Start small.' },
    { fen: START, say: 'Choose one opening for White, one answer to 1.e4 and one answer to 1.d4.' },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'],
      say: 'One simple choice for White is the Italian Game.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5'],
      say: 'Against 1.e4, answering 1...e5 teaches the open positions well.',
    },
    {
      fen: START, line: ['d2d4', 'd7d5', 'c2c4', 'e7e6'],
      say: 'Against 1.d4, the Queen’s Gambit Declined is a sound choice.',
    },
    {
      fen: START,
      say: 'Learn the ideas: where your pieces belong and which pawn moves you are aiming for.',
    },
    {
      fen: START,
      say: 'After a game, find the first moment you were unsure, and learn one idea about it.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'What is a repertoire?',
      choices: ['The openings you choose to play', 'A list of all openings', 'The last part of a game'],
      answer: 0,
      explain: 'It is your own set.',
    },
    {
      question: 'What helps most when your opponent leaves the moves you know?',
      choices: ['Understanding the ideas', 'Memorising more moves in order', 'Playing as fast as possible'],
      answer: 0,
      explain: 'Ideas still help in positions you have never seen.',
    },
  ],
};
