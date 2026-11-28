// A whole world: a room, a stone board and picture pieces. Data only.
// `tall` is how high a piece stands, in squares.
const piece = (file, width, height, tall) => ({ file, width, height, tall });

export default {
  id: 'wizard-castle',
  name: "Wizard's Castle",
  room: 'room.webp',
  board: 'board.webp',
  preview: 'preview.webp',
  margin: 0.0512, // the carved border, as a share of the board picture
  sparks: { w: '#ff9a2e', b: '#a66bff' },
  pieces: {
    w: {
      K: piece('wk.webp', 134, 344, 1.46),
      Q: piece('wq.webp', 121, 322, 1.37),
      B: piece('wb.webp', 111, 326, 1.33),
      N: piece('wn.webp', 135, 294, 1.24),
      R: piece('wr.webp', 108, 236, 1.08),
      P: piece('wp.webp', 91, 201, 0.92),
    },
    b: {
      K: piece('bk.webp', 134, 344, 1.46),
      Q: piece('bq.webp', 120, 322, 1.37),
      B: piece('bb.webp', 111, 326, 1.33),
      N: piece('bn.webp', 135, 294, 1.24),
      R: piece('br.webp', 107, 236, 1.08),
      P: piece('bp.webp', 91, 200, 0.92),
    },
  },
};
