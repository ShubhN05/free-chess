const DARK = '7k/8/5K2/8/4N3/8/3B4/8 w - -';
const LIGHT = '8/8/k1BN4/2K5/8/8/8/8 w - -';

export default {
  id: 'bishop-knight-mate',
  watch: [
    {
      fen: DARK,
      say: 'King, bishop and knight can force mate against a lone king. It is the hardest of the basic mates.',
    },
    {
      fen: DARK,
      say: 'Mate can be forced only in a corner of the bishop’s colour. This dark bishop needs a1 or h8.',
      marks: ['a1', 'h8'],
    },
    {
      fen: DARK,
      say: 'With the black king already in the right corner, the three pieces close in and mate.',
      line: ['f6g6', 'h8g8', 'd2h6', 'g8h8', 'h6g7', 'h8g8', 'e4f6'],
    },
    {
      fen: LIGHT,
      say: 'A light bishop needs a light corner, such as a8. Watch the king being squeezed toward it.',
      line: ['c6b5', 'a6a7', 'c5c6', 'a7b8', 'c6b6', 'b8a8'],
      marks: ['a8'],
    },
    {
      fen: 'k7/8/1K1N4/1B6/8/8/8/8 w - -',
      say: 'Check from the knight, then check from the bishop: checkmate in the corner.',
      line: ['b6c7', 'a8a7', 'd6c8', 'a7a8', 'b5c6'],
    },
    {
      fen: LIGHT,
      say: 'From a bad start this can take over 30 moves of exact play, so the 50-move rule is close.',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: '7k/8/6KN/8/8/8/3B4/8 w - -', moves: 1,
      say: 'The king is in the right corner. Give checkmate with the bishop.',
      wrong: 'Not mate. The bishop must check along the long diagonal.',
    },
    {
      goal: 'mate', fen: '7k/8/6KB/8/4N3/8/8/8 w - -', moves: 2,
      say: 'Checkmate in two moves.',
      wrong: 'That does not force mate in time. Start with a bishop check.',
      wrongLater: 'The first move was right. Now find the move that gives checkmate.',
    },
  ],
  checks: [
    {
      fen: DARK,
      question: 'Your bishop moves on dark squares. In which corner can you force mate?',
      choices: ['a1 or h8', 'a8 or h1', 'Any corner'],
      answer: 0,
      explain: 'a1 and h8 are dark squares, like your bishop’s.',
    },
    {
      question: 'Which rule makes a slow attempt risky?',
      choices: ['The 50-move rule', 'Castling', 'En passant'],
      answer: 0,
      explain: 'Fifty moves each without a capture or pawn move lets a player claim a draw.',
    },
  ],
};
