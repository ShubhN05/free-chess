const PINNED = '4k3/1pp2ppp/2n5/1B6/3P4/8/PPP2PPP/4K3 w - -';
const RELATIVE = '3qk3/8/8/3b4/8/8/8/3RK3 w - -';

export default {
  id: 'pin',
  watch: [
    {
      fen: PINNED,
      say: 'A pinned piece cannot move, or should not, because something more valuable stands behind it.',
      arrows: [['b5', 'e8']],
    },
    {
      fen: PINNED,
      say: 'This knight may not move at all: it would leave the king in check. This is an absolute pin.',
      marks: ['c6'],
    },
    {
      fen: RELATIVE,
      say: 'This bishop may move, but then the rook takes the queen. This is a relative pin.',
      arrows: [['d1', 'd8']],
    },
    {
      fen: PINNED, line: ['d4d5'],
      say: 'A pinned piece cannot run away, so attack it again, best with something cheap like a pawn.',
    },
  ],
  tries: [
    {
      goal: 'tap', fen: '4k3/4r3/8/8/8/2n5/4B3/4K3 w - -', squares: ['e2'],
      say: 'Black has just moved. Tap the white piece that is pinned.',
      wrong: 'Which white piece cannot move without exposing the king?',
    },
    {
      goal: 'move', fen: PINNED, accept: ['d4d5'],
      say: 'Black’s knight is pinned. Attack it with a pawn and win it.',
      wrong: 'Which pawn can hit the pinned knight?',
    },
  ],
  checks: [
    {
      question: 'What makes an absolute pin different?',
      choices: ['The piece behind is the king, so moving is not allowed', 'It lasts for the whole game', 'Only bishops can do it'],
      answer: 0,
      explain: 'The rules never let you leave your king in check.',
    },
    {
      question: 'Which pieces can pin?',
      choices: ['Bishops, rooks and queens', 'Knights and pawns', 'Only the queen'],
      answer: 0,
      explain: 'A pin needs a piece that attacks along a straight line.',
    },
  ],
};
