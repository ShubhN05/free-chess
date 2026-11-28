const START = '4k3/1q6/8/8/4N3/8/8/4R1K1 w - -';
const RETI = 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq -';

export default {
  id: 'double-check',
  watch: [
    {
      fen: START,
      say: 'Double check means two pieces give check at once. It comes from a discovered check.',
    },
    {
      fen: START, line: ['e4d6'],
      say: 'Knight and rook both give check. Blocking or capturing one is not enough: the king must move.',
      arrows: [['d6', 'e8'], ['e1', 'e8']],
    },
    {
      fen: '4k3/1q6/3N4/8/8/8/8/4R1K1 b - -', line: ['e8d7', 'd6b7'],
      say: 'The king steps away and the knight takes the queen.',
    },
    {
      fen: RETI, line: ['d3d8', 'e8d8', 'd2g5'],
      say: 'A famous finish by Réti in 1910: a queen sacrifice, then a double check.',
    },
    {
      fen: 'rnbk1b1r/pp3ppp/2p5/4q1B1/4n3/8/PPP2PPP/2KR1BNR b - -', line: ['d8c7', 'g5d8'],
      say: 'Whichever way the king goes, mate follows. Black’s extra queen could not help.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: START, accept: ['e4d6'],
      say: 'Give a double check that also wins the queen.',
      wrong: 'Both knight and rook must give check, with the queen under attack.',
    },
    {
      goal: 'line', fen: RETI, side: 'w', line: ['d3d8', 'e8d8', 'd2g5', 'd8c7', 'g5d8'],
      say: 'Play Réti’s finish: queen, then double check, then mate.',
      wrong: 'Start with the queen check on d8, then bring the bishop to g5.',
    },
  ],
  checks: [
    {
      question: 'How can you answer a double check?',
      choices: ['Only by moving the king', 'By blocking either check', 'By capturing either checking piece'],
      answer: 0,
      explain: 'One move cannot block or capture two checkers, so the king must move. It may capture as it goes.',
    },
    {
      question: 'Where does a double check come from?',
      choices: ['A piece moves with check and uncovers a second check', 'Two moves in a row', 'A pawn that gives check twice'],
      answer: 0,
      explain: 'It is the strongest kind of discovered check.',
    },
  ],
};
