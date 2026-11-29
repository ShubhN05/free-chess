// The game page. It draws what the controller says and shows its questions.
import { Game, squareName, toSan } from '../../engine/index.js';
import { createBoard } from '../../board/2d/board.js';
import { createSceneBoard } from '../../board/scene/scene-board.js';
import { pieceNode, applyThemeColours } from '../../board/2d/pieces.js';
import { loadTheme, DEFAULTS } from '../../../themes/index.js';
import { loadWorld } from '../../shared/worlds.js';
import { el } from '../../shared/dom.js';
import { showDialog } from '../../shared/dialog.js';
import { GAME_KEY, newGameId } from '../../shared/storage.js';
import { createBotClient } from '../../bot/client.js';
import { createPlayController } from './controller.js';
import {
  capturedPieces, moveRows, resultText, hintText, clockText, fill,
} from './view-model.js';
import { createClock } from './clock.js';
import { newClockState } from '../../shared/time-controls.js';
import { resolveColour } from './setup-model.js';
import { promotionQuestion } from '../promotion.js';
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
  const bot = createBotClient();
  let controller = null;
  let board = null;
  let theme = null;
  let dialog = null;
  let asked = null; // the question now on screen
  let endShown = false;
  let gone = false;
  let gameId = '';
  let motion = store.loadMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let savedState = ''; // what was last saved, so that only real changes are written

  const button = (label, onclick, extra = '') =>
    el('button', { type: 'button', class: `btn ${extra}`.trim(), onclick }, label);
  const buttons = {
    hint: button(words.buttons.hint, () => controller?.hint()),
    undo: button(words.buttons.undo, () => controller?.undo()),
    flip: button(words.buttons.flip, () => controller?.flip()),
    offer: button(words.buttons.offer, () => controller?.offerDraw()),
    resign: button(words.buttons.resign, () => controller?.resign()),
    newGame: button(words.buttons.newGame, () => leave()),
    home: button(words.buttons.home, () => go('home')),
    motion: button('', () => setMotion(!motion), 'wide'),
    // Last, so that appearing and disappearing moves no other button.
    claim: button(words.buttons.claim, () => controller?.claim(), 'gold'),
  };

  const status = el('p', { class: 'status', role: 'status' });
  const hint = el('p', { class: 'hint', role: 'status' });
  const versus = el('p', { class: 'versus' });
  const trouble = el('p', { class: 'trouble', role: 'alert' },
    words.failed, button(words.retry, () => controller?.retry()));
  trouble.hidden = true;
  buttons.hint.hidden = true;
  const above = el('div', { class: 'taken' });
  const below = el('div', { class: 'taken' });
  const clockBox = () => {
    const box = el('div', { class: 'clock', role: 'timer' });
    box.hidden = true;
    return box;
  };
  const clockAbove = clockBox();
  const clockBelow = clockBox();
  const slot = el('div', { class: 'board-slot' });
  const moves = el('ol', { class: 'moves' });
  const page = el('div', { class: 'game' },
    el('div', { class: 'board-column' }, status, versus, trouble,
      el('div', { class: 'player' }, above, clockAbove), slot,
      el('div', { class: 'player' }, below, clockBelow)),
    el('div', { class: 'side' },
      el('div', { class: 'actions' }, Object.values(buttons)),
      hint,
      el('div', { class: 'panel' }, el('h2', {}, words.moves), moves)));
  root.append(page);

  function drawMotion() {
    buttons.motion.textContent = words.buttons[motion ? 'motionOn' : 'motionOff'];
  }

  function setMotion(on) {
    motion = on;
    store.saveMotion(on);
    board?.setMotion(on);
    drawMotion();
  }

  drawMotion();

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
    const { ask: asks, colour } = text;
    if (question.type === 'promotion') {
      ask(promotionQuestion(question.color, theme), answer);
    } else if (question.type === 'resign') {
      const message = controller.view().mode.type === 'computer'
        ? asks.resign.mine
        : fill(asks.resign.message, { colour: colour[question.color] });
      yesNo(asks.resign, message, answer);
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

  // The same opponent again; a "random" colour is drawn afresh.
  function nextMode(mode) {
    if (mode.type !== 'computer' || store.loadChoice().colour !== 'random') return mode;
    return { ...mode, human: resolveColour('random') };
  }

  // "You play White · Easy", and whether the computer is busy.
  function drawVersus(view) {
    if (view.mode.type !== 'computer') {
      versus.replaceChildren();
      return;
    }
    const line = fill(words.youPlay, {
      colour: text.colour[view.mode.human], level: text.setup.levels[view.mode.level],
    });
    versus.replaceChildren(...[line,
      view.thinking && el('span', { class: 'thinking' }, ` · ${words.thinking}`)].filter(Boolean));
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
        const { autoFlip, mode, clock } = controller.view();
        begin({
          id: newGameId(),
          game: new Game(),
          autoFlip,
          flipped: false,
          mode: nextMode(mode),
          clock: clock ? newClockState(clock) : null,
        });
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
      ...pieces.map(piece => pieceNode(piece, theme)));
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

  // Shows both clocks beside the player they belong to.
  function drawClocks(view) {
    const top = otherColor(view.orientation);
    for (const [box, colour] of [[clockAbove, top], [clockBelow, view.orientation]]) {
      box.hidden = !view.clock;
      if (!view.clock) continue;
      const left = view.clock[colour];
      const shown = clockText(left);
      if (box.textContent !== shown) box.textContent = shown;
      box.setAttribute('aria-label', `${fill(words.clockOf, { colour: text.colour[colour] })} ${shown}`);
      box.classList.toggle('running', view.clock.running === colour);
      // Nearly out: under a tenth of the starting time, and under half a minute.
      box.classList.toggle('low', left < Math.min(30000, view.clock.minutes * 6000));
    }
  }

  // Looks at the clock several times a second.
  const ticking = setInterval(() => {
    if (!controller || !board || controller.tick()) return;
    const view = controller.view();
    if (view.clock?.running) drawClocks(view);
  }, 100);

  // The time is written down whenever the page may be left.
  const keepTime = () => {
    const time = controller?.clockState();
    if (time) store.saveClock(gameId, time);
  };
  const hidden = () => { if (document.visibilityState === 'hidden') keepTime(); };
  window.addEventListener('pagehide', keepTime);
  document.addEventListener('visibilitychange', hidden);

  const stateOf = ({ autoFlip, flipped }) =>
    JSON.stringify([controller.game.toJSON(), autoFlip, flipped]);

  function update() {
    const view = controller.view();
    const message = resultText(view.status, view.turn, view.mode);
    const computer = view.mode.type === 'computer';
    const state = stateOf(view);
    if (state !== savedState) {
      savedState = state;
      const { autoFlip, flipped, mode } = view;
      store.saveGame({
        id: gameId, game: controller.game, autoFlip, flipped, mode, clock: controller.clockState(),
      });
    }

    board.setOrientation(view.orientation);
    board.setPosition(view.board, view.lastMove);
    board.setHighlights(view);
    status.textContent = message;
    hint.textContent = view.claim === 'choosing' ? words.choose : hintText(view.hint, view.board);

    const taken = capturedPieces(controller.game.history());
    const top = otherColor(view.orientation);
    drawTaken(above, top, taken[top]);
    drawTaken(below, view.orientation, taken[view.orientation]);
    drawMoves();
    drawClocks(view);

    buttons.undo.disabled = !view.canUndo;
    buttons.claim.hidden = view.claim === 'none';
    buttons.claim.textContent = words.buttons[view.claim === 'choosing' ? 'cancelClaim' : 'claim'];
    // Buttons are greyed out, not removed, so they stay where they are.
    buttons.offer.hidden = computer;
    buttons.offer.disabled = view.status.over;
    buttons.resign.disabled = view.status.over;
    buttons.hint.hidden = !computer;
    buttons.hint.disabled = view.status.over || view.thinking || view.hinting;
    trouble.hidden = !view.botFailed;
    drawVersus(view);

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
        // The last move is seen before the result covers the board.
        const game = controller;
        board.settled().then(() => {
          if (!gone && endShown && controller === game && game.view().status.over) showEnd(message);
        });
      }
    }
  }

  function begin(start) {
    controller?.destroy();
    endShown = false;
    asked = null;
    gameId = start.id ?? '';
    controller = createPlayController({
      ...start,
      clock: start.clock ? createClock(start.clock) : null,
      bot,
      onChange: update,
    });
    savedState = stateOf(controller.view());
    update();
  }

  // The same game was played in another tab: show its newest state here.
  function follow(event) {
    if (event.key !== GAME_KEY || !board) return;
    const saved = store.loadGame();
    if (!saved || saved.id !== gameId) return;
    // When only the time has changed, nothing else needs to start again.
    const { autoFlip, flipped } = saved;
    if (saved.clock && controller
      && JSON.stringify([saved.game.toJSON(), autoFlip, flipped]) === stateOf(controller.view())) {
      controller.adoptClock(saved.clock);
      return;
    }
    dialog?.close();
    begin(saved);
  }
  window.addEventListener('storage', follow);

  async function open() {
    const [boardTheme, style, colours] = await Promise.all(
      ['boards', 'styles', 'colours'].map(kind => loadTheme(kind, DEFAULTS[kind])));
    if (gone) return;
    theme = { board: boardTheme, style, colours, world: null };
    applyThemeColours(page, theme);
    show(createBoard);
    begin(session);
    await enterWorld(store.loadWorld());
  }

  // The classic board stands in until a chosen world's pictures have arrived.
  async function enterWorld(chosen) {
    if (chosen === 'classic') return;
    // Saved pictures arrive in a moment: wait that long before showing classic.
    const reveal = () => slot.classList.remove('waiting');
    slot.classList.add('waiting');
    const patience = setTimeout(reveal, 700);
    const world = await loadWorld(chosen);
    clearTimeout(patience);
    reveal();
    // Never change the board under a finger.
    while (!gone && world && board.holding()) await board.released();
    if (gone || !world) return;
    theme = { ...theme, world };
    // Someone using the keyboard stays on the same square.
    const squares = () => [...slot.querySelectorAll('.sq')];
    const focused = squares().indexOf(document.activeElement);
    board.destroy();
    show(createSceneBoard);
    update();
    if (focused >= 0) squares()[focused].focus();
  }

  function show(create) {
    board = create(slot, {
      onTap: square => controller.tap(square),
      onDragStart: square => controller.select(square),
      onDrop: (from, to) => controller.drop(from, to),
      canDrag: square => controller.canDrag(square),
      describe,
    });
    board.setTheme(theme);
    board.setMotion(motion);
  }

  open();

  return () => {
    gone = true;
    keepTime();
    clearInterval(ticking);
    window.removeEventListener('pagehide', keepTime);
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('storage', follow);
    dialog?.close();
    controller?.destroy();
    bot.destroy();
    board?.destroy();
  };
}
