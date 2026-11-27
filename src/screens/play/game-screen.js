// The game page. It draws what the controller says and shows its questions.
import { Game, squareName, toSan } from '../../engine/index.js';
import { createBoard } from '../../board/2d/board.js';
import { pieceElement, applyThemeColours } from '../../board/2d/pieces.js';
import { loadTheme, DEFAULTS } from '../../../themes/index.js';
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { GAME_KEY, newGameId } from '../../shared/storage.js';
import { createPlayController } from './controller.js';
import { capturedPieces, moveRows, statusText, fill } from './view-model.js';
import text from '../../../content/play.js';

const otherColor = color => (color === 'w' ? 'b' : 'w');

// "e2, white pawn", for screen readers.
function describe(square, piece) {
  if (!piece) return `${square}, ${text.board.empty}`;
  const color = text.colour[piece === piece.toUpperCase() ? 'w' : 'b'].toLowerCase();
  return `${square}, ${color} ${text.board.pieces[piece.toUpperCase()]}`;
}

export function gameScreen(root, context) {
  const { store, go } = context;
  const session = context.session ?? store.loadGame();
  context.session = null;
  if (!session) {
    go('play', { replace: true });
    return null;
  }

  const words = text.game;
  let controller = null;
  let board = null;
  let theme = null;
  let dialog = null;
  let asked = null; // the question now on screen
  let endShown = false;
  let gone = false;
  let gameId = '';
  let savedState = ''; // what was last saved, so that only real changes are written

  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  const buttons = {
    undo: button(words.buttons.undo, () => controller?.undo()),
    flip: button(words.buttons.flip, () => controller?.flip()),
    claim: button(words.buttons.claim, () => controller?.claim(), 'gold'),
    offer: button(words.buttons.offer, () => controller?.offerDraw()),
    resign: button(words.buttons.resign, () => controller?.resign()),
    newGame: button(words.buttons.newGame, () => leave()),
    home: button(words.buttons.home, () => go('home')),
  };

  const status = el('p', { class: 'status', role: 'status' });
  const hint = el('p', { class: 'hint' });
  const above = el('div', { class: 'taken' });
  const below = el('div', { class: 'taken' });
  const slot = el('div', { class: 'board-slot' });
  const moves = el('ol', { class: 'moves' });
  const page = el('div', { class: 'game' },
    el('div', { class: 'board-column' }, status, above, slot, below),
    el('div', { class: 'side' },
      el('div', { class: 'actions' }, Object.values(buttons)),
      hint,
      el('div', { class: 'panel' }, el('h2', {}, words.moves), moves)));
  root.append(page);

  // Shows one question box; `then` gets the answer unless the box is closed.
  async function ask(options, then) {
    dialog?.close();
    const current = showDialog({
      ...options,
      onCreate: element => applyThemeColours(element, theme),
    });
    dialog = current;
    const value = await current.result;
    if (dialog === current) dialog = null;
    then(value);
  }

  const yesNo = (words_, message, then) => ask({
    title: words_.title,
    message,
    buttons: [{ label: words_.yes, value: true, primary: true }, { label: words_.no, value: false }],
    dismissValue: false,
  }, then);

  function askQuestion(question) {
    const answer = value => controller.answer(value);
    const { ask: asks, colour, board: names } = text;
    if (question.type === 'promotion') {
      const choices = ['Q', 'R', 'B', 'N'].map(type => {
        const piece = question.color === 'w' ? type : type.toLowerCase();
        return {
          label: el('span', { class: 'choice-piece' },
            pieceElement(piece, theme.style), el('small', {}, names.pieces[type])),
          value: type,
          name: names.pieces[type],
        };
      });
      ask({
        title: asks.promotion.title,
        message: asks.promotion.message,
        buttons: [...choices, { label: asks.promotion.cancel, value: null }],
        dismissValue: null,
        dismissOnOutside: true,
      }, answer);
    } else if (question.type === 'resign') {
      yesNo(asks.resign, fill(asks.resign.message, { colour: colour[question.color] }), answer);
    } else if (question.type === 'draw-offer') {
      const names_ = { colour: colour[question.by], other: colour[otherColor(question.by)] };
      yesNo(asks.offer, fill(asks.offer.message, names_), answer);
    } else {
      let message = asks.claim.now;
      if (question.move) {
        const { from, to } = question.move;
        const move = controller.game.legalMoves(squareName(from)).find(m => m.to === to);
        message = fill(asks.claim.move, { move: toSan(controller.game.position, move) });
      }
      yesNo(asks.claim, message, answer);
    }
  }

  function showEnd(message) {
    const { end } = text;
    ask({
      title: end.title,
      message,
      buttons: [
        { label: end.again, value: 'again', primary: true },
        { label: end.home, value: 'home' },
        { label: end.see, value: 'see' },
      ],
      dismissValue: 'see',
    }, value => {
      if (value === 'home') go('home');
      if (value === 'again') {
        const { autoFlip } = controller.view();
        begin({ id: newGameId(), game: new Game(), autoFlip, flipped: false });
      }
    });
  }

  function leave() {
    if (!controller) return;
    const restart = () => {
      store.clearGame();
      go('play');
    };
    const inProgress = !controller.game.status().over && controller.game.history().length > 0;
    if (!inProgress) restart();
    else yesNo(text.ask.leave, text.ask.leave.message, yes => { if (yes) restart(); });
  }

  function drawTaken(element, color, pieces) {
    element.replaceChildren(
      el('span', {}, fill(words.takenBy, { colour: text.colour[color] })),
      ...pieces.map(piece => pieceElement(piece, theme.style)));
  }

  function drawMoves() {
    const rows = moveRows(controller.game.toJSON().start, controller.game.history());
    moves.replaceChildren(...(rows.length
      ? rows.map(row => el('li', {},
        el('span', { class: 'number' }, `${row.number}.`),
        el('span', {}, row.white),
        el('span', {}, row.black)))
      : [el('li', { class: 'none' }, words.noMoves)]));
    moves.scrollTop = moves.scrollHeight;
  }

  const stateOf = ({ autoFlip, flipped }) =>
    JSON.stringify([controller.game.toJSON(), autoFlip, flipped]);

  function update() {
    const view = controller.view();
    const message = statusText(view.status, view.turn);
    const state = stateOf(view);
    if (state !== savedState) {
      savedState = state;
      const { autoFlip, flipped } = view;
      store.saveGame({ id: gameId, game: controller.game, autoFlip, flipped });
    }

    board.setOrientation(view.orientation);
    board.setPosition(view.board);
    board.setHighlights(view);
    status.textContent = message;
    hint.textContent = view.claim === 'choosing' ? words.choose : '';

    const taken = capturedPieces(controller.game.history());
    const top = otherColor(view.orientation);
    drawTaken(above, top, taken[top]);
    drawTaken(below, view.orientation, taken[view.orientation]);
    drawMoves();

    buttons.undo.disabled = !view.canUndo;
    buttons.claim.hidden = view.claim === 'none';
    buttons.claim.textContent = words.buttons[view.claim === 'choosing' ? 'cancelClaim' : 'claim'];
    buttons.offer.hidden = view.status.over;
    buttons.resign.hidden = view.status.over;

    if (!view.status.over) endShown = false;
    if (view.pending) {
      if (view.pending !== asked) {
        asked = view.pending;
        askQuestion(view.pending);
      }
    } else {
      asked = null;
      if (view.status.over && !endShown) {
        endShown = true;
        showEnd(message);
      }
    }
  }

  function begin(start) {
    controller?.destroy();
    endShown = false;
    asked = null;
    gameId = start.id ?? '';
    controller = createPlayController({ ...start, onChange: update });
    savedState = stateOf(controller.view());
    update();
  }

  // The same game was played in another tab: show its newest state here.
  function follow(event) {
    if (event.key !== GAME_KEY || !board) return;
    const saved = store.loadGame();
    if (!saved || saved.id !== gameId) return;
    dialog?.close();
    begin(saved);
  }
  window.addEventListener('storage', follow);

  async function open() {
    const [boardTheme, style, colours] = await Promise.all(
      ['boards', 'styles', 'colours'].map(kind => loadTheme(kind, DEFAULTS[kind])));
    if (gone) return;
    theme = { board: boardTheme, style, colours };
    applyThemeColours(page, theme);
    board = createBoard(slot, {
      onTap: square => controller.tap(square),
      onDragStart: square => controller.select(square),
      onDrop: (from, to) => controller.drop(from, to),
      canDrag: square => controller.canDrag(square),
      describe,
    });
    board.setTheme(theme);
    begin(session);
  }

  open();

  return () => {
    gone = true;
    window.removeEventListener('storage', follow);
    dialog?.close();
    controller?.destroy();
    board?.destroy();
  };
}
