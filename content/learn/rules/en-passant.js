const JUMPED = '4k3/8/8/3pP3/8/8/8/4K3 w - d6';

export default {
  id: 'en-passant',
  watch: [
    {
      fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - -',
      say: 'Black’s pawn jumps two squares and lands right beside the white pawn.',
      move: 'd7d5',
    },
    {
      fen: JUMPED,
      say: 'White may capture it as if it had moved only one square.',
      arrows: [['e5', 'd6']],
      move: 'e5d6',
    },
    {
      fen: '4k3/8/3P4/8/8/8/8/4K3 b - -',
      say: 'The black pawn is gone. This capture is called en passant, French for “in passing”.',
      marks: ['d5'],
    },
    { fen: JUMPED, say: 'You can do it only on the very next move. Play anything else and the chance is gone.' },
    {
      fen: JUMPED,
      say: 'Only a pawn can capture this way, and only against a pawn that has just moved two squares.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: JUMPED, accept: ['e5d6'],
      say: 'The black pawn has just moved two squares. Capture it en passant.',
      hint: 'Move your pawn diagonally to the square the black pawn passed.',
    },
    {
      goal: 'move', fen: '4k3/8/8/6Pp/8/8/8/4K3 w - h6', accept: ['g5h6'],
      say: 'It works on this side too. Capture en passant.',
      hint: 'The black pawn passed h6.',
    },
    {
      goal: 'move', fen: '4k3/8/8/8/3pP3/8/8/4K3 b - e3', accept: ['d4e3'],
      say: 'Now you are Black. White’s pawn has just jumped two squares. Capture it.',
      hint: 'Your pawn goes to e3.',
    },
  ],
  checks: [
    {
      question: 'When may you capture en passant?',
      choices: ['Only on the very next move', 'At any later time', 'Only in the endgame'],
      answer: 0,
      explain: 'The right lasts for one move only.',
    },
    {
      question: 'Which piece can capture en passant?',
      choices: ['A pawn', 'A knight', 'Any piece'],
      answer: 0,
      explain: 'It is a special pawn move.',
    },
  ],
};
