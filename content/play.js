// Every visible word of the play pages.
export default {
  colour: { w: 'White', b: 'Black' },

  status: {
    turn: '{colour} to move',
    check: ' (check)',
    wins: { checkmate: '{colour} wins by checkmate.', resignation: '{loser} resigned. {colour} wins.' },
    draws: {
      stalemate: 'Draw by stalemate.',
      'dead-position': 'Draw: checkmate is impossible.',
      fivefold: 'Draw: same position five times.',
      seventyfive: 'Draw: 75 moves each without a capture or pawn move.',
      threefold: 'Draw: same position three times.',
      fifty: 'Draw: 50 moves each without a capture or pawn move.',
      agreement: 'Draw agreed.',
      resignation: 'Draw: the other side cannot checkmate.',
    },
  },

  board: {
    empty: 'empty',
    pieces: { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' },
  },

  setup: {
    title: 'Play',
    opponent: 'Who do you play against?',
    friend: 'Friend, same device',
    friendHint: 'Two players take turns.',
    computer: 'Computer',
    computerHint: 'Play on your own.',
    level: 'Level',
    levels: { easy: 'Easy', medium: 'Medium', hard: 'Hard', master: 'Master' },
    levelHints: {
      easy: 'For new players',
      medium: 'For casual players',
      hard: 'A real challenge',
      master: 'Our strongest',
    },
    yourColour: 'Your colour',
    colours: { w: 'White', b: 'Black', random: 'Random' },
    autoFlip: 'Turn the board after each move',
    start: 'Start game',
    resume: 'Continue game',
    replace: {
      title: 'New game',
      message: 'Start a new game? The unfinished game will be lost.',
      yes: 'Start new game',
      no: 'Keep the old game',
    },
  },

  game: {
    youPlay: 'You play {colour} · {level}',
    thinking: 'Computer is thinking…',
    failed: 'The computer could not move.',
    retry: 'Try again',
    youWin: 'You win. ',
    computerWins: 'The computer wins. ',
    resigned: 'You resigned. The computer wins.',
    hintWords: 'Hint: move the {piece} from {from} to {to}.',
    moves: 'Moves',
    noMoves: 'No moves yet.',
    takenBy: 'Taken by {colour}',
    choose: 'Draw claim: tap a ringed piece, then the marked square.',
    buttons: {
      hint: 'Hint',
      undo: 'Undo',
      flip: 'Flip',
      claim: 'Claim draw',
      cancelClaim: 'Cancel claim',
      offer: 'Offer draw',
      resign: 'Resign',
      newGame: 'New game',
      home: 'Home',
      motionOn: 'Animation: on',
      motionOff: 'Animation: off',
    },
  },

  ask: {
    promotion: { title: 'Promote your pawn', message: 'Choose a piece.', cancel: 'Cancel' },
    resign: {
      title: 'Resign',
      message: '{colour}, do you want to resign?',
      mine: 'Do you want to resign?',
      yes: 'Resign',
      no: 'Keep playing',
    },
    offer: { title: 'Draw offer', message: '{colour} offers a draw. {other}, do you accept?', yes: 'Accept', no: 'Refuse' },
    claim: {
      title: 'Claim a draw',
      now: 'Claim a draw in this position?',
      move: 'Play {move} and claim a draw?',
      yes: 'Claim draw',
      no: 'Not now',
    },
    leave: {
      title: 'New game',
      message: 'Start a new game? The current game will be lost.',
      yes: 'New game',
      no: 'Keep playing',
    },
  },

  end: { title: 'Game over', again: 'Play again', home: 'Home', see: 'See board' },
};
