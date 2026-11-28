export default {
  id: 'time-management',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Many games are timed. If your time runs out, you usually lose.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'An increment adds a few seconds after every move. A delay waits before your clock starts to run.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Spend little time on moves you know, and more when the position is sharp or about to change.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'Look at the clock now and then, so that enough time is left for the end of the game.',
    },
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'If you have almost no time, play safe, simple moves and keep an eye on your king.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'Where is your time best spent?',
      choices: ['On difficult and important moments', 'Equally on every move', 'On the first move'],
      answer: 0,
      explain: 'Not every move needs the same care.',
    },
    {
      question: 'What does an increment do?',
      choices: ['Adds time after each move', 'Takes time away', 'Stops both clocks'],
      answer: 0,
      explain: 'It helps you avoid running out in the endgame.',
    },
  ],
};
