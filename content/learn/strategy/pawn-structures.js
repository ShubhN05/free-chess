export default {
  id: 'pawn-structures',
  watch: [
    {
      fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - -',
      say: 'An isolated pawn has no friendly pawn on the files beside it. Only pieces can guard it.',
      marks: ['d4'],
    },
    {
      fen: '4k3/pp3ppp/8/8/8/2P5/P1P2PPP/4K3 w - -',
      say: 'Doubled pawns stand one behind the other on the same file. They cannot protect each other.',
      marks: ['c2', 'c3'],
    },
    {
      fen: '4k3/pp3ppp/3p4/4p3/4P3/8/PPP2PPP/4K3 w - -',
      say: 'A backward pawn has been left behind by its neighbours and cannot advance safely.',
      marks: ['d6'],
    },
    {
      fen: '4k3/pp3ppp/8/3P4/2P5/8/P4PPP/4K3 w - -',
      say: 'Connected pawns can protect each other and are usually strong.',
      marks: ['c4', 'd5'],
    },
    {
      fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - -',
      say: 'None of these is simply bad. A lone centre pawn can also give your pieces space and open lines.',
    },
  ],
  tries: [
    {
      goal: 'tap',
      fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - -',
      squares: ['d4'],
      say: 'Tap White’s isolated pawn.',
      wrong: 'Which white pawn has no white pawn on either neighbouring file?',
    },
    {
      goal: 'tap',
      fen: '4k3/pp3ppp/8/8/8/2P5/P1P2PPP/4K3 w - -',
      squares: ['c2', 'c3'],
      say: 'Tap both of White’s doubled pawns.',
      wrong: 'Find two white pawns on the same file.',
    },
  ],
  checks: [
    {
      question: 'What is an isolated pawn?',
      choices: [
        'One with no friendly pawn on the neighbouring files',
        'One that has not moved',
        'One that is about to queen',
      ],
      answer: 0,
      explain: 'No other pawn can protect it.',
      fen: '4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - -',
    },
    {
      question: 'Why do pawn moves need care?',
      choices: [
        'Pawns cannot go back, so the shape stays',
        'Pawns are worth more than queens',
        'Each pawn may move only once',
      ],
      answer: 0,
      explain: 'The pawn structure shapes the whole game.',
    },
  ],
};
