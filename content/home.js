// Every visible word of the home page.
export default {
  name: 'Free Chess',
  tag: 'Free · No login · PC and phone',
  titleTop: 'Master the',
  titleGold: 'royal game',
  intro: 'Play chess free, right in your browser. No payment and no login.',
  playNow: 'Play now',
  learnNow: 'Start learning',
  board: {
    src: 'assets/hero-board.webp',
    alt: 'A wooden chess board with gold and black pieces set up to start a game',
    width: 937,
    height: 484,
  },
  choose: 'Choose your path',
  soon: 'Coming soon',
  cards: [
    { name: 'Play', text: 'Play the computer or a friend.', glyph: '♚', route: 'play' },
    { name: 'Learn the moves', text: 'Lessons from the first square, step by step.', glyph: '♞', route: 'learn' },
    { name: 'Rules', text: 'Check, checkmate, castling and more.', glyph: '♜', route: 'learn/rules' },
    { name: 'Rankings', text: 'Piece values, ratings and titles.', glyph: '♛', route: 'learn/rankings' },
    { name: 'Themes', text: 'Pick how your board looks.', glyph: '♝', route: 'themes' },
  ],
};
