const START = '8/3k4/8/3K4/8/8/8/7R w - -';

export default {
  id: 'rook-mate',
  watch: [
    { fen: START, say: 'A rook and king can mate too, but only by working together.' },
    {
      fen: START,
      say: 'With the kings facing each other, a rook check drives the black king back a rank.',
      line: ['h1h7', 'd7e8'],
    },
    {
      fen: '4k3/7R/8/3K4/8/8/8/8 w - -',
      say: 'The rook now cuts the king off. White’s king walks up and follows it.',
      line: ['d5e5', 'e8d8', 'e5e6', 'd8c8'],
    },
    {
      fen: '2k5/7R/4K3/8/8/8/8/8 w - -',
      say: 'Keep following, and the black king is pushed into the corner.',
      line: ['e6d6', 'c8b8', 'd6c6', 'b8a8'],
    },
    {
      fen: 'k7/7R/2K5/8/8/8/8/8 w - -',
      say: 'One more king step, and Black has only one square to go to.',
      line: ['c6b6', 'a8b8'],
    },
    {
      fen: '1k6/7R/1K6/8/8/8/8/8 w - -',
      say: 'The kings face each other again, and the rook check is checkmate.',
      line: ['h7h8'],
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '1k6/7R/1K6/8/8/8/8/8 w - -', moves: 1,
      say: 'The kings face each other. Give checkmate.',
      wrong: 'Not mate. Check along the top rank.',
    },
    {
      goal: 'mate', fen: 'k7/7R/2K5/8/8/8/8/8 w - -', moves: 2,
      say: 'Checkmate in two moves.',
      wrong: 'That does not force mate in time. Bring your king one step closer.',
      wrongLater: 'The first move was right. Now find the move that gives checkmate.',
    },
  ],
  checks: [
    {
      question: 'Can a rook mate a lone king without help from its own king?',
      choices: ['No', 'Yes'],
      answer: 0,
      explain: 'The king must cover the squares in front of the enemy king.',
    },
    {
      question: 'When does the rook check push the king back or mate it?',
      choices: [
        'When the two kings face each other with one square between them',
        'Whenever the rook is next to the king',
        'Only on the first move',
      ],
      answer: 0,
      explain: 'Facing kings block the three squares in front, so the check does the rest.',
    },
  ],
};
