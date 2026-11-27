const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'manners-clocks',
  watch: [
    { fen: START, say: 'Players usually shake hands or greet each other before and after a game.' },
    { fen: START, say: 'Touch-move: on your turn, if you touch your own piece on purpose, you must move it if you can.' },
    { fen: START, say: 'If you touch an opponent’s piece on purpose, you must capture it if you can.' },
    { fen: START, say: 'To straighten a piece on your turn, first say “I adjust” (in French, “j’adoube”).' },
    { fen: START, say: 'In tournaments, do not carry a phone or other device unless the arbiter, the referee, allows it.' },
    { fen: START, say: 'To offer a draw, first make your move, then offer, then press your clock.' },
    { fen: START, say: 'A chess clock gives each player their own time. Only the clock of the player to move runs.' },
    {
      fen: START,
      say: 'Blitz gives each player 10 minutes or less, rapid between 10 and 60, standard longer. Extra seconds per move count too.',
    },
  ],
  tries: [],
  checks: [
    {
      question: 'On your turn you touch your knight on purpose. What must you do?',
      choices: [
        'Move that knight if it has a legal move',
        'Nothing, you may move any piece',
        'Give up your turn',
      ],
      answer: 0,
      explain: 'That is the touch-move rule.',
    },
    {
      question: 'When should you offer a draw?',
      choices: [
        'After making your move, before pressing your clock',
        'While your opponent is thinking',
        'Before the game starts',
      ],
      answer: 0,
      explain: 'Move first, then offer, then press the clock.',
    },
    {
      question: 'What do you say before straightening a piece?',
      choices: ['“I adjust”', '“Check”', '“Draw”'],
      answer: 0,
      explain: 'Say it first, so it does not count as touching the piece to move it.',
    },
  ],
};
