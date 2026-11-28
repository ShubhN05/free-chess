export default {
  id: 'planning',
  watch: [
    {
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      say: 'A plan is a short goal for your next few moves, chosen from what the position shows.',
    },
    {
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      say: 'First question: where is the enemy weak? A pawn with no friendly pawn on the files beside it is often a target.',
      marks: ['d5'],
    },
    {
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      say: 'Second question: which of your pieces does the least? This knight in the corner needs a better square.',
      marks: ['h1'],
    },
    {
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      say: 'Move it step by step towards the centre.',
      arrows: [['h1', 'g3'], ['g3', 'f5']],
    },
    {
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      say: 'Third question: what does the other side want? Check that before you carry on with your own idea.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '2r3k1/pp3ppp/8/3p4/3P4/2P1P3/PP3PPP/R5KN w - -',
      squares: ['h1'],
      say: 'Tap the white piece that is doing the least.',
      wrong: 'Which piece has the fewest squares and is farthest from the action?',
    },
    {
      goal: 'tap',
      fen: '6k1/pp3ppp/8/3p4/8/2N1P3/PP3PPP/6K1 w - -',
      squares: ['d5'],
      say: 'Tap the black pawn with no black pawn on the files beside it.',
      wrong: 'Look for a pawn with no black pawn on either file beside it.',
    },
  ],
  checks: [
    {
      question: 'What is a good first step in making a plan?',
      choices: [
        'Find weaknesses and your worst-placed piece',
        'Move the same piece again and again',
        'Push every pawn',
      ],
      answer: 0,
      explain: 'The position itself suggests what to do.',
    },
    {
      question: 'Should a plan ever change?',
      choices: ['Yes, when the position changes', 'No, never', 'Only after move forty'],
      answer: 0,
      explain: 'A new weakness or threat can call for a new plan.',
    },
  ],
};
