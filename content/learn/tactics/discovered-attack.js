const START = '3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - -';
const KNIGHT = '4k3/8/8/8/q3N3/8/8/4R1K1 w - -';

export default {
  id: 'discovered-attack',
  watch: [
    {
      fen: START,
      say: 'A discovered attack: one piece moves out of the way and another piece behind it attacks.',
      arrows: [['d1', 'd8']],
    },
    {
      fen: START, line: ['d3h7'],
      say: 'The bishop leaves with check. Now the rook attacks the queen.',
    },
    {
      fen: '3q2k1/5ppB/8/8/8/8/5PPP/3R2K1 b - -', line: ['g8h7', 'd1d8'],
      say: 'Black must deal with the check first, so the queen is lost for a bishop.',
    },
    {
      fen: KNIGHT,
      say: 'When the uncovered piece gives check, it is a discovered check. The moving piece is free to attack.',
      arrows: [['e1', 'e8']],
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'w', line: ['d3h7', 'g8h7', 'd1d8'],
      say: 'Move your bishop with check so the rook can win the queen.',
      wrong: 'The bishop must leave the file with a check.',
    },
    {
      goal: 'move', fen: KNIGHT, accept: ['e4c3', 'e4c5'],
      say: 'Give a discovered check with the knight and attack the queen at the same time.',
      wrong: 'Move the knight to a square from which it attacks the queen.',
    },
  ],
  checks: [
    {
      question: 'In a discovered attack, which piece gives the hidden attack?',
      choices: ['The one behind, once the front piece moves', 'The one that moved', 'Always the king'],
      answer: 0,
      explain: 'The moving piece opens the line.',
    },
    {
      question: 'Why is a discovered check so strong?',
      choices: [
        'The check must be answered while the moving piece does something else',
        'It ends the game at once',
        'It cannot be blocked',
      ],
      answer: 0,
      explain: 'You get two threats with one move.',
    },
  ],
};
