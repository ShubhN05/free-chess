const DECOY = '3q2k1/5pp1/8/6N1/8/8/5PP1/6KR w - -';
const DEFLECT = '1r5k/1P4pp/8/8/8/8/5PPP/2R3K1 w - -';

export default {
  id: 'deflection-decoy',
  watch: [
    {
      fen: DEFLECT,
      say: 'Deflection pulls a defender away from its job. This black rook is stopping the white pawn.',
      arrows: [['b8', 'b7']],
    },
    {
      fen: DEFLECT, line: ['c1c8', 'b8c8', 'b7c8q'],
      say: 'The check forces the rook to leave. The pawn takes it, becomes a queen and gives mate.',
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
      goal: 'mate', fen: DEFLECT, moves: 2,
      say: 'Pull the black rook away from the pawn, and mate in two moves.',
      wrong: 'Which check forces the black rook to move?',
      wrongLater: 'The rook has left its post. Let your pawn finish the game.',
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
