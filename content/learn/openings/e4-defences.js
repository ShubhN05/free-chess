const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const OPEN_SICILIAN = ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3'];

export default {
  id: 'e4-defences',
  watch: [
    { fen: START, say: 'When White opens 1.e4, Black has many good replies. Each leads to a different kind of game.' },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'],
      say: 'Two Knights Defence: 3...Nf6 attacks e4 in the Italian. Plan: active play; if 4.Ng5, strike back in the centre with d5.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6'],
      say: 'Berlin Defence: against the Ruy Lopez the knight attacks e4. Plan: a very solid game, often with an early queen trade.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'g8f6'],
      say: 'Petrov Defence: Black answers the attack on e5 by attacking e4. Plan: if 3.Nxe5, play d6 first and only then take on e4.',
    },
    {
      fen: START, line: ['e2e4', 'e7e5', 'g1f3', 'd7d6'],
      say: 'Philidor Defence: a pawn supports e5. Plan: solid but a little cramped; develop, castle and free your pieces later.',
    },
    {
      fen: START, line: ['e2e4', 'c7c5'],
      say: 'Sicilian Defence: 1...c5 fights for d4 from the side and makes an uneven game. Plan: use the c-file and play on the queenside.',
    },
    {
      fen: START, line: [...OPEN_SICILIAN, 'a7a6'],
      say: 'Sicilian Najdorf: the small move 5...a6 takes b5 from White. Plan: stay flexible, play e5 or e6, and advance with b5.',
    },
    {
      fen: START, line: [...OPEN_SICILIAN, 'g7g6'],
      say: 'Sicilian Dragon: the bishop will go to g7 on the long diagonal. Plan: press toward White’s queenside. Very sharp.',
    },
    {
      fen: START,
      line: ['e2e4', 'c7c5', 'g1f3', 'b8c6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'e7e5'],
      say: 'Sicilian Sveshnikov: 5...e5 chases the knight but leaves a weak square on d5. Plan: very active pieces make up for it.',
    },
    {
      fen: START, line: ['e2e4', 'e7e6', 'd2d4', 'd7d5'],
      say: 'French Defence: e6 prepares d5. Plan: attack White’s centre with c5. Take care of your light bishop, which e6 shuts in.',
    },
    {
      fen: START, line: ['e2e4', 'c7c6', 'd2d4', 'd7d5'],
      say: 'Caro-Kann Defence: c6 prepares d5 and leaves the light bishop free. Plan: a sound pawn shape and early development of that bishop.',
    },
    {
      fen: START, line: ['e2e4', 'd7d5'],
      say: 'Scandinavian Defence: Black challenges e4 at once. Plan: after exd5, win the pawn back with the queen or a knight, then develop.',
    },
    {
      fen: START, line: ['e2e4', 'd7d6', 'd2d4', 'g8f6', 'b1c3', 'g7g6'],
      say: 'Pirc Defence: Black lets White take the centre, then hits it. Plan: bishop to g7, castle, and strike with e5 or c5.',
    },
    {
      fen: START, line: ['e2e4', 'g7g6'],
      say: 'Modern Defence: g6 and Bg7 come first, keeping the knights free to choose. Plan: attack White’s centre later.',
    },
    {
      fen: START, line: ['e2e4', 'g8f6'],
      say: 'Alekhine Defence: the knight tempts White’s pawns forward. Plan: attack those pawns once they have advanced far.',
    },
  ],
  tries: [
    {
      goal: 'line', fen: START, side: 'b',
      line: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6'],
      say: 'Play the Sicilian as Black: c5, d6, take on d4, then bring the knight to f6.',
      wrong: 'The order is c5, d6, cxd4, Nf6.',
    },
    {
      goal: 'line', fen: START, side: 'b', line: ['e2e4', 'e7e6', 'd2d4', 'd7d5'],
      say: 'Play the French Defence as Black: e6, then d5.',
      wrong: 'First e6, then d5.',
    },
  ],
  checks: [
    {
      question: 'Which defence begins 1...c5?',
      choices: ['Sicilian Defence', 'French Defence', 'Caro-Kann Defence'],
      answer: 0,
      explain: 'The French begins e6 and the Caro-Kann c6.',
    },
    {
      question: 'In the French Defence, which black piece is shut in by the pawn on e6?',
      choices: ['The light bishop', 'The dark bishop', 'The king’s rook'],
      answer: 0,
      explain: 'The bishop on c8 moves on light squares and e6 blocks its road.',
    },
    {
      question: 'Which defence invites White’s pawns forward with a knight on f6?',
      choices: ['Alekhine Defence', 'Philidor Defence', 'Scandinavian Defence'],
      answer: 0,
      explain: 'The Alekhine begins 1.e4 Nf6.',
    },
  ],
};
