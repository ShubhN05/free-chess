const ZUG = '8/8/2K5/3p4/3Pk3/8/8/8 w - -';
const FORT = '6k1/8/6KP/8/8/3B4/8/8 b - -';

export default {
  id: 'zugzwang-fortress',
  watch: [
    {
      fen: ZUG,
      say: 'Zugzwang means every move makes your position worse, but you must move. Here White can put Black in zugzwang.',
    },
    {
      fen: ZUG, line: ['c6c5'],
      say: 'White attacks the black pawn and leaves Black to move. Black has to let go of it.',
      arrows: [['c5', 'd5']],
    },
    {
      fen: '8/8/8/2Kp4/3Pk3/8/8/8 b - -', line: ['e4f5', 'c5d5'],
      say: 'The king steps away and the pawn falls. White wins.',
    },
    {
      fen: FORT,
      say: 'A fortress is a set-up the stronger side cannot break into, however long it tries.',
      marks: ['h8', 'g8'],
    },
    {
      fen: FORT, line: ['g8h8'],
      say: 'The bishop cannot attack h8, so the king stays in the corner. A draw.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: ZUG, accept: ['c6c5'],
      say: 'White to move and win. Put Black in zugzwang.',
      wrong: 'Attack the black pawn in such a way that Black must move next.',
      hint: 'Step beside the black pawn.',
    },
    {
      goal: 'move', fen: FORT, accept: ['g8h8'],
      say: 'You are Black. Only one move reaches the fortress.',
      wrong: 'Which square can the white bishop never attack?',
    },
  ],
  checks: [
    {
      question: 'What is zugzwang?',
      choices: [
        'Having to move when every move does harm',
        'A check that cannot be blocked',
        'A draw agreed by both players',
      ],
      answer: 0,
      explain: 'The word is German for “forced to move”.',
    },
    {
      question: 'What is a fortress?',
      choices: [
        'A defence the stronger side cannot get through',
        'A king that has castled',
        'Two rooks on one file',
      ],
      answer: 0,
      explain: 'Knowing one can save a game that looks lost.',
    },
  ],
};
