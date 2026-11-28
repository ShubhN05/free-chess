const FACING = '8/8/4k3/8/4K3/8/8/8 w - -';
const DEFEND = '4k3/8/8/4K3/4P3/8/8/8 b - -';

export default {
  id: 'opposition',
  watch: [
    {
      fen: FACING,
      say: 'Two kings face each other with one square between them. Neither may step onto the squares in between.',
      marks: ['d5', 'e5', 'f5'],
    },
    {
      fen: FACING,
      say: 'The side that must move has to give way. The other side “has the opposition”.',
    },
    {
      fen: DEFEND, line: ['e8e7'],
      say: 'Black steps in front of the white king and takes the opposition. This holds the draw.',
      arrows: [['e7', 'e5']],
    },
    {
      fen: '8/4k3/8/4K3/4P3/8/8/8 w - -', line: ['e5d5', 'e7d7'],
      say: 'Whichever side the white king tries, the black king faces it again.',
    },
  ],
  tries: [
    {
      goal: 'tap', fen: '8/4k3/8/8/4K3/8/8/8 w - -', squares: ['e5'],
      say: 'Tap the square where the white king would face Black with one square between.',
      wrong: 'Count: there must be exactly one empty square between the kings.',
    },
    {
      goal: 'move', fen: DEFEND, accept: ['e8e7'],
      say: 'You are Black. Only one move draws. Take the opposition.',
      wrong: 'That lets the white king get in front of its pawn. Face it.',
      hint: 'Put your king two squares from the white king, on the same file.',
    },
  ],
  checks: [
    {
      question: 'Who has the opposition when the kings face each other like this?',
      choices: ['The side that does not have to move', 'Always White', 'The side with more pawns'],
      answer: 0,
      explain: 'The side to move must step aside.',
      fen: FACING,
    },
    {
      question: 'Why does the opposition matter in king and pawn endings?',
      choices: [
        'It decides which king can advance',
        'It wins a piece at once',
        'It lets the pawn move backwards',
      ],
      answer: 0,
      explain: 'The king that gives way lets the other one through.',
    },
  ],
};
