export default {
  id: 'centre-space',
  watch: [
    {
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      say: 'The four central squares matter most. Pieces there reach more of the board.',
      marks: ['d4', 'e4', 'd5', 'e5'],
    },
    {
      fen: '4k3/pppp1ppp/8/8/4P3/8/PPPP1PPP/4K3 w - -',
      say: 'Two pawns side by side in the centre take squares away from the enemy.',
      line: ['d2d4'],
    },
    {
      fen: '4k3/pppp1ppp/8/8/3PP3/8/PPP2PPP/4K3 w - -',
      say: 'These squares are now hard for Black to use.',
      marks: ['c5', 'd5', 'e5', 'f5'],
    },
    {
      fen: '4k3/ppp2ppp/3pp3/8/2PPP3/8/PP3PPP/4K3 w - -',
      say: 'Space is the room behind your pawns. With more of it, your pieces move about more easily.',
    },
    {
      fen: '4k3/pppp1ppp/8/3PP3/2P2P2/8/PP4PP/4K3 w - -',
      say: 'A big centre must be defended. Pawns pushed too far can become targets.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
      squares: ['d4', 'e4', 'd5', 'e5'],
      say: 'Tap the four central squares.',
      wrong: 'The centre is the four squares in the very middle.',
    },
    {
      goal: 'move',
      fen: '4k3/pppp1ppp/8/8/4P3/8/PPPP1PPP/4K3 w - -',
      accept: ['d2d4'],
      say: 'Build a two-pawn centre: add a second pawn on a centre square beside the first.',
      wrong: 'The centre squares are d4, e4, d5 and e5.',
    },
  ],
  checks: [
    {
      question: 'Why are central squares valuable?',
      choices: [
        'Pieces there reach more squares',
        'They are worth extra points',
        'Pieces there cannot be taken',
      ],
      answer: 0,
      explain: 'From the middle a piece can turn either way.',
    },
    {
      question: 'If your opponent has more space, what often helps you?',
      choices: [
        'Trading some pieces',
        'Moving no pieces at all',
        'Giving up your centre pawns for nothing',
      ],
      answer: 0,
      explain: 'With fewer pieces, a cramped side has room again.',
    },
  ],
};
