export default {
  id: 'trading',
  watch: [
    {
      fen: '1r1q2k1/5pp1/7p/8/8/5N2/5PPP/1R1Q2K1 w - -',
      say: 'Trading means swapping pieces of about equal value. Here White has an extra knight.',
      marks: ['f3'],
    },
    {
      fen: '1r1q2k1/5pp1/7p/8/8/5N2/5PPP/1R1Q2K1 w - -',
      say: 'When you are ahead in material, trading pieces usually makes the win easier.',
      line: ['d1d8', 'b8d8'],
    },
    {
      fen: '3r2k1/5pp1/7p/8/8/5N2/5PPP/1R4K1 w - -',
      say: 'With the queens gone, Black has little chance to attack.',
    },
    {
      fen: '1r1q2k1/5pp1/7p/8/8/5N2/5PPP/1R1Q2K1 w - -',
      say: 'When you are behind, keep pieces on, and try to trade pawns instead.',
    },
    {
      fen: '1r1q2k1/5pp1/7p/8/8/5N2/5PPP/1R1Q2K1 w - -',
      say: 'Also trade a bad piece for a good one, or an attacker when your king is in danger.',
    },
  ],
  tries: [
    {
      goal: 'move',
      fen: '1r1q2k1/5pp1/7p/8/8/5N2/5PPP/1R1Q2K1 w - -',
      accept: ['d1d8'],
      say: 'You are a knight ahead. Exchange the queens.',
      wrong: 'Find the move that swaps queen for queen.',
    },
  ],
  checks: [
    {
      question: 'You are a piece ahead. What is usually wise?',
      choices: ['Trade pieces', 'Avoid every trade', 'Give the piece back'],
      answer: 0,
      explain: 'The extra piece counts for more with fewer pieces around.',
    },
    {
      question: 'You are behind in material. What should you usually keep?',
      choices: ['Pieces on the board', 'No pieces at all', 'Only your king'],
      answer: 0,
      explain: 'More pieces mean more chances.',
    },
  ],
};
