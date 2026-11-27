// Turning theme data into piece pictures and colours.

// `style` is a checked piece theme (our own files, validated before use).
export function pieceElement(piece, style) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 45 45');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `piece ${piece === piece.toUpperCase() ? 'white' : 'black'}`);
  svg.innerHTML = style.pieces[piece.toUpperCase()];
  return svg;
}

export function applyThemeColours(element, { board, colours }) {
  const values = {
    '--square-light': board.light,
    '--square-dark': board.dark,
    '--board-frame': board.frame,
    '--white-fill': colours.white.fill,
    '--white-line': colours.white.line,
    '--black-fill': colours.black.fill,
    '--black-line': colours.black.line,
  };
  for (const [name, value] of Object.entries(values)) element.style.setProperty(name, value);
}
