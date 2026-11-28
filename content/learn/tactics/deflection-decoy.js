const DECOY = '3q2k1/5pp1/8/6N1/8/8/5PP1/6KR w - -';
const DEFLECT = '6k1/5ppp/5n2/3q4/8/8/3Q1PPP/4R1K1 w - -';

export default {
  id: 'deflection-decoy',
  watch: [
    {
      fen: DEFLECT,
      say: 'Deflection pulls a defender away from its job. Here the knight guards the black queen.',
      arrows: [['f6', 'd5']],
    },
    {
      fen: DEFLECT, line: ['e1e8', 'f6e8', 'd2d5'],
      say: 'The rook check forces the knight to leave, and the queen falls. Taking at once also works here.',
    },
    {
      fen: DECOY,
      say: 'A decoy is different: it lures a piece, often the king, onto a bad square.',
      marks: ['h8'],
    },
    {
      fen: DECOY, line: ['h1h8', 'g8h8', 'g5f7'],
      say: 'The rook is given up. Once the king takes it, the knight forks king and queen.',
    },
  ],
  tries: [
    {
      goal: 'tap', fen: DEFLECT, squares: ['f6'],
      say: 'Tap the black piece you would like to pull away from the queen.',
      wrong: 'Which piece could take back if you captured on d5?',
    },
    {
      goal: 'line', fen: DECOY, side: 'w', line: ['h1h8', 'g8h8', 'g5f7', 'h8g8', 'f7d8'],
      say: 'Lure the king with your rook, fork it with the knight and win the queen.',
      wrong: 'Begin by offering the rook with check.',
    },
  ],
  checks: [
    {
      question: 'What is a decoy?',
      choices: ['A move that lures a piece onto a bad square', 'A move that hides your king', 'A draw offer'],
      answer: 0,
      explain: 'It is often a sacrifice with check.',
    },
    {
      question: 'What is deflection?',
      choices: ['Forcing a defender away from what it protects', 'Moving a pawn two squares', 'Trading every piece'],
      answer: 0,
      explain: 'Without its guard, the target can be taken.',
    },
  ],
};
