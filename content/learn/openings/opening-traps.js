const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';
const PINNED = ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'f1c4', 'c8g4', 'b1c3', 'g7g6'];
const OFFER = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'c6d4'];

export default {
  id: 'opening-traps',
  watch: [
    {
      fen: START,
      say: 'A trap offers something that looks free. Knowing two famous ones teaches you to check before you take.',
    },
    {
      fen: START, line: PINNED,
      say: 'Black’s bishop pins the knight on f3: if the knight moves, the queen behind it can be taken. But look closer.',
    },
    {
      fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq -',
      line: ['f3e5'],
      say: 'The knight takes on e5 all the same, leaving the queen to be captured. This is Légal’s trap.',
    },
    {
      fen: 'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq -',
      line: ['g4d1', 'c4f7', 'e8e7', 'c3d5'],
      say: 'If Black grabs the queen, a bishop check and a knight check end the game. Taking the knight on e5 was safer.',
    },
    {
      fen: START, line: OFFER,
      say: 'A second trap: Black’s knight leaves e5 apparently free. This is the Blackburne Shilling trap.',
    },
    {
      fen: 'r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq -',
      line: ['f3e5', 'd8g5', 'e5f7', 'g5g2'],
      say: 'If White takes the pawn, the queen comes to g5 and hits two things. Grabbing more only makes it worse.',
    },
    {
      fen: 'r1b1kbnr/pppp1Npp/8/8/2BnP3/8/PPPP1PqP/RNBQK2R w KQkq -',
      line: ['h1f1', 'g2e4', 'c4e2', 'd4f3'],
      say: 'It ends with a knight mate. Calmly taking on d4 at move four would have been fine for White.',
    },
    {
      fen: START,
      say: 'Before you take a gift, ask: why was it offered, and what can my opponent do next?',
    },
  ],
  tries: [
    {
      goal: 'mate', fen: 'rn1q1bnr/ppp1kB1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ -', moves: 1,
      say: 'Black has taken your queen. Finish Légal’s trap with mate.',
      wrong: 'Not mate. Which knight can reach a square that finishes the job?',
    },
    {
      goal: 'mate', fen: 'r1b1kbnr/pppp1Npp/8/8/3nq3/8/PPPPBP1P/RNBQKR2 b Qkq -', moves: 1,
      say: 'You are Black. White has just blocked the check. Give checkmate.',
      wrong: 'Not mate. Look for a knight check.',
    },
  ],
  checks: [
    {
      question: 'Your opponent offers a piece that looks free. What should you do first?',
      choices: ['Check what they can do after you take it', 'Take it at once', 'Offer a draw'],
      answer: 0,
      explain: 'A moment of checking avoids most traps.',
    },
    {
      question: 'In Légal’s trap, what does White seem to give away?',
      choices: ['The queen', 'A rook', 'The king’s bishop only'],
      answer: 0,
      explain: 'Capturing the queen runs into mate.',
    },
  ],
};
