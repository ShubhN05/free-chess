const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'draws',
  watch: [
    { fen: START, say: 'A draw means nobody wins. A game can be drawn in several ways.' },
    { fen: START, say: 'Agreement: both players agree to a draw. Some tournaments limit when this is allowed.' },
    { fen: '7k/5Q2/6K1/8/8/8/8/8 b - -', say: 'Stalemate: the player to move has no legal move and is not in check.' },
    {
      fen: '4k3/8/8/8/8/8/8/4KB2 w - -',
      say: 'Dead position: no moves at all could ever lead to mate. King and bishop against king is one.',
    },
    {
      fen: START,
      say: 'Same position three times, same player to move: a player may claim a draw. Five times: it is a draw by itself.',
    },
    {
      fen: START,
      say: 'Fifty moves each with no capture and no pawn move: a player may claim a draw.',
    },
    {
      fen: START,
      say: 'At seventy-five such moves each, the draw is automatic, unless the last move gave checkmate.',
    },
    {
      fen: '4k3/8/8/8/8/8/8/4K3 w - -',
      say: 'If your time runs out you lose, but it is a draw if your opponent could never checkmate you.',
    },
  ],
  tries: [
    {
      goal: 'move', fen: '4k3/8/8/8/8/8/4q3/4K3 w - -', accept: ['e1e2'],
      say: 'Capture the last black piece, so that nobody can ever win.',
    },
    {
      goal: 'move', fen: '4k3/8/8/8/8/6p1/5B2/4K3 w - -', accept: ['f2g3'],
      say: 'A bishop alone cannot mate. Remove Black’s last pawn to make a dead position.',
      wrong: 'Take the black pawn with your bishop.',
    },
  ],
  checks: [
    {
      question: 'Which draw happens by itself, with no claim?',
      choices: ['Stalemate', 'The same position three times', 'Fifty moves without a capture or pawn move'],
      answer: 0,
      explain: 'The other two must be claimed by a player.',
    },
    {
      question: 'How many times must a position appear before a player may claim a draw?',
      choices: ['Three', 'Two', 'Five'],
      answer: 0,
      explain: 'Three times allows a claim. Five times ends the game by itself.',
    },
    {
      question: 'Your time runs out, but your opponent has only a king. What is the result?',
      choices: ['A draw', 'You lose', 'The game goes on'],
      answer: 0,
      explain: 'A lone king could never checkmate you.',
    },
  ],
};
