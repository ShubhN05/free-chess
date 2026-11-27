export default {
  id: 'check',
  watch: [
    {
      fen: '4k3/8/8/8/8/8/8/4R1K1 b - -',
      say: 'The rook attacks the black king. When a king is attacked, it is in check.',
      arrows: [['e1', 'e8']],
    },
    {
      fen: '4k3/8/8/8/8/8/8/4R1K1 b - -',
      say: 'A check must be answered at once. First way: move the king to a safe square.',
      move: 'e8d7',
    },
    {
      fen: '4k3/8/8/2b5/8/8/8/4R2K b - -',
      say: 'Second way: block, by putting a piece between the king and the attacker.',
      move: 'c5e7',
    },
    {
      fen: '4k3/8/8/8/8/2b5/8/4R2K b - -',
      say: 'Third way: capture the piece that gives check.',
      move: 'c3e1',
    },
    {
      fen: '4k3/4b3/8/8/8/8/8/4R2K b - -',
      say: 'You may never leave your king in check. This bishop cannot move, because the rook would then attack the king.',
      marks: ['e7'],
      arrows: [['e1', 'e7']],
    },
  ],
  tries: [
    {
      goal: 'move', fen: '4r2k/8/8/8/8/8/8/4K3 w - -', accept: ['e1d1', 'e1d2', 'e1f1', 'e1f2'],
      say: 'Your king is in check. Move it to safety.',
      wrong: 'The king must leave the line the rook attacks.',
      hint: 'Step off the e-file.',
    },
    {
      goal: 'move', fen: '7k/8/8/8/8/8/5BPP/r6K w - -', accept: ['f2g1', 'f2e1'],
      say: 'Your king cannot move. Block the check with your bishop.',
      hint: 'Put the bishop on the first rank, between the rook and your king.',
    },
    {
      goal: 'move', fen: '7k/8/8/8/8/8/5PPP/5rK1 w - -', accept: ['g1f1'],
      say: 'Get out of check by capturing the attacker.',
      hint: 'Nothing protects the rook.',
    },
  ],
  checks: [
    {
      question: 'What does check mean?',
      choices: ['The king is attacked', 'The game is over', 'A pawn can be captured'],
      answer: 0,
      explain: 'Check is an attack on the king that must be answered.',
    },
    {
      question: 'What are the three ways out of check?',
      choices: [
        'Move the king, block, or capture the attacker',
        'Move any piece, wait, or castle',
        'Capture any piece, block, or offer a draw',
      ],
      answer: 0,
      explain: 'Move, block or capture.',
    },
    {
      question: 'May you ignore a check and make another plan first?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'Your very next move must deal with the check.',
    },
  ],
};
