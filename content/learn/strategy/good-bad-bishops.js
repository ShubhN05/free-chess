export default {
  id: 'good-bad-bishops',
  watch: [
    {
      fen: '4k3/pp3ppp/4p3/3p4/3P4/2P1P3/PP3PPP/2B1KB2 w - -',
      say: 'A bishop stays on one colour. When your own pawns stand on that colour, they get in its way.',
      marks: ['c3', 'd4', 'e3'],
    },
    {
      fen: '4k3/pp3ppp/4p3/3p4/3P4/2P1P3/PP3PPP/2B1KB2 w - -',
      say: 'This dark bishop is “bad”: its own pawns block it.',
      marks: ['c1'],
    },
    {
      fen: '4k3/pp3ppp/4p3/3p4/3P4/2P1P3/PP3PPP/2B1KB2 w - -',
      say: 'The light bishop is “good”: its colour is free of your central pawns.',
      marks: ['f1'],
    },
    {
      fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -',
      say: 'One remedy: bring the bishop out before your pawns close the door.',
      line: ['c1f4'],
    },
    {
      fen: '4k3/pp3ppp/4p3/3p4/3P4/2P1P3/PP3PPP/2B1KB2 w - -',
      say: 'Other remedies: trade the bad bishop, or move pawns to the other colour.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '4k3/pp3ppp/4p3/3p4/3P4/2P1P3/PP3PPP/2B1KB2 w - -',
      squares: ['c1'],
      say: 'Tap White’s bad bishop.',
      wrong: 'Which bishop stands on the same colour as most of its central pawns?',
    },
    {
      goal: 'move',
      fen: 'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq -',
      accept: ['c1f4', 'c1g5'],
      say: 'Bring your dark bishop outside the pawns.',
      wrong: 'Bring the bishop out beyond your own pawns, to f4 or g5.',
    },
  ],
  checks: [
    {
      question: 'What makes a bishop “bad”?',
      choices: ['Its own pawns stand on its colour', 'It has not castled', 'It is next to the king'],
      answer: 0,
      explain: 'They limit where it can go.',
    },
    {
      question: 'Which is one way to deal with a bad bishop?',
      choices: ['Trade it for a good enemy piece', 'Hide it in the corner', 'Give it away for nothing'],
      answer: 0,
      explain: 'Swapping it off removes the problem.',
    },
  ],
};
