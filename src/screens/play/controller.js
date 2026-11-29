// What each tap, drag and button does during a game. No screen code here.
import { squareName, squareIndex } from '../../engine/index.js';

const PROMOTIONS = ['Q', 'R', 'B', 'N'];
const named = ({ from, to }) => ({ from: squareName(from), to: squareName(to) });
const colorOfPiece = piece => (piece === piece.toUpperCase() ? 'w' : 'b');

export function createPlayController({
  game, autoFlip = false, flipped = false, mode = { type: 'friend' }, bot = null,
  clock = null, onChange = () => {},
}) {
  const vsComputer = mode.type === 'computer';
  const human = vsComputer ? mode.human : null;

  let selected = null;
  let pending = null; // a question waiting for an answer
  let promoting = null; // the move waiting for a promotion choice
  let choosing = false; // picking the move for a draw claim
  let destroyed = false;
  let thinking = null; // the computer's turn being worked out
  let hinting = null; // a hint being worked out
  let hint = null;
  let botFailed = false;

  const over = () => game.status().over;
  const busy = () => destroyed || pending !== null;
  const computerTurn = () => vsComputer && game.position.turn !== human;
  const idle = () => !busy() && !over() && !computerTurn();

  // Ends the game if a clock has run out. Everything waiting is dropped.
  function flag() {
    if (!clock || destroyed || over()) return false;
    // Only the side to move can run out: its clock is the one that runs.
    const { turn } = game.position;
    if (clock.left(turn) > 0) return false;
    clock.stop();
    stopBot();
    game.timeOut(turn);
    pending = null;
    promoting = null;
    selected = null;
    choosing = false;
    hint = null;
    return true;
  }

  function stopBot() {
    if (thinking || hinting) bot.cancel();
    thinking = null;
    hinting = null;
  }

  function stopHint() {
    if (hinting) {
      bot.cancel();
      hinting = null;
    }
    hint = null;
  }

  // Starts the computer if it is its turn and nothing else is in the way.
  function think() {
    if (busy() || thinking || botFailed || !computerTurn() || over()) return;
    const request = {};
    thinking = request;
    const current = () => thinking === request && !destroyed;
    const left = clock
      ? [{ left: clock.left(game.position.turn), increment: clock.increment }]
      : [];
    bot.think(game.toJSON(), mode.level, ...left).then(
      answer => {
        if (!current()) return;
        thinking = null;
        // A reply that comes after the computer's time is gone does not count.
        if (!flag()) play(answer);
        // If that ended the game, a question still waiting no longer matters.
        if (over()) pending = null;
        changed();
      },
      () => {
        if (!current()) return;
        thinking = null;
        botFailed = true;
        changed();
      },
    );
  }

  function changed() {
    if (over()) clock?.stop();
    think();
    onChange();
  }

  function moved() {
    // Whoever has just moved is the side no longer to move.
    clock?.press(game.position.turn === 'w' ? 'b' : 'w');
    if (over()) clock?.stop();
    selected = null;
    hint = null;
    if (autoFlip && !vsComputer) flipped = false;
  }

  // Carries out the computer's answer.
  function play(answer) {
    let done = null;
    if (answer?.type === 'move') done = game.play(answer.move);
    if (answer?.type === 'claim') done = game.claimDraw(answer.move ?? undefined);
    if (done) moved();
    else botFailed = true;
  }

  // The moves that may be made right now.
  const available = () => (choosing ? game.claimOptions().moves : game.legalMoves());
  const movable = square => idle() && available().some(move => move.from === square);

  function targets() {
    if (computerTurn()) return [];
    const moves = available();
    if (selected === null) {
      if (!choosing) return [];
      // Ring the pieces that have a claiming move.
      return [...new Set(moves.map(m => m.from))].map(square => ({ square, capture: true }));
    }
    const found = new Map();
    for (const move of moves) {
      if (move.from === selected) found.set(move.to, { square: move.to, capture: move.captured !== null });
    }
    return [...found.values()];
  }

  function attempt(from, to) {
    stopHint();
    if (choosing) {
      pending = { type: 'claim', move: { from, to } };
      return;
    }
    const move = named({ from, to });
    if (game.needsPromotion(move.from, move.to)) {
      promoting = move;
      pending = { type: 'promotion', color: game.position.turn };
    } else if (game.play(move)) moved();
  }

  const reaches = square => targets().some(target => target.square === square);

  function ask(question) {
    // With a clock running, the computer goes on thinking while a question waits.
    if (clock) stopHint();
    else stopBot();
    hint = null;
    selected = null;
    choosing = false;
    pending = question;
    changed();
  }

  // In a computer game only your own moves can be taken back. With a clock
  // nothing can, as in a tournament.
  function canUndo() {
    if (clock) return false;
    if (!vsComputer) return game.history().length > 0 || over();
    return game.status().reason === 'resignation'
      || game.history().some(move => colorOfPiece(move.piece) === human);
  }

  const answers = {
    promotion(value) {
      if (PROMOTIONS.includes(value) && game.play({ ...promoting, promotion: value })) moved();
    },
    resign(value, { color }) {
      if (value === true) game.resign(color);
    },
    'draw-offer': value => {
      if (value === true) game.agreeDraw();
    },
    claim(value, { move }) {
      if (value !== true) return;
      if (!move) game.claimDraw();
      else if (game.claimDraw(named(move))) moved();
    },
  };

  const controller = {
    game,

    view() {
      const { board, turn } = game.position;
      const status = game.status();
      const last = game.history().at(-1);
      let claim = 'none';
      if (!computerTurn()) {
        const options = game.claimOptions();
        if (options.now || options.moves.length) claim = 'available';
        if (choosing) claim = 'choosing';
      }
      let base = autoFlip ? turn : 'w';
      if (vsComputer) base = human;
      return {
        board,
        turn,
        orientation: flipped ? (base === 'w' ? 'b' : 'w') : base,
        selected,
        targets: targets(),
        lastMove: last ? { from: last.from, to: last.to } : null,
        check: status.check ? board.indexOf(turn === 'w' ? 'K' : 'k') : null,
        status,
        pending,
        claim,
        canUndo: canUndo(),
        autoFlip,
        flipped,
        mode,
        clock: clock ? { ...clock.state(), running: clock.running() } : null,
        thinking: thinking !== null,
        hinting: hinting !== null,
        hint,
        botFailed,
      };
    },

    canDrag: movable,

    tap(square) {
      if (flag()) {
        changed();
        return;
      }
      if (!idle()) return;
      if (selected !== null && reaches(square)) attempt(selected, square);
      else selected = square !== selected && movable(square) ? square : null;
      changed();
    },

    // Picking a piece up to drag it.
    select(square) {
      if (!movable(square)) return;
      selected = square;
      changed();
    },

    drop(from, to) {
      if (flag()) {
        changed();
        return;
      }
      if (!movable(from)) return;
      selected = from;
      if (to !== null && reaches(to)) attempt(from, to);
      changed();
    },

    undo() {
      if (busy() || !canUndo()) return;
      const resigned = game.status().reason === 'resignation';
      stopBot();
      botFailed = false;
      if (!game.undo()) return;
      // Against the computer, go back to your own turn. Taking back a
      // resignation changes nothing else: the game just carries on.
      if (!resigned) {
        while (computerTurn() && game.history().length) game.undo();
      }
      choosing = false;
      moved();
      changed();
    },

    flip() {
      if (busy()) return;
      flipped = !flipped;
      changed();
    },

    resign() {
      if (busy() || over()) return;
      ask({ type: 'resign', color: human ?? game.position.turn });
    },

    offerDraw() {
      if (vsComputer || !idle()) return;
      ask({ type: 'draw-offer', by: game.position.turn });
    },

    claim() {
      if (!idle()) return;
      const { now, moves } = game.claimOptions();
      if (choosing) choosing = false;
      else if (now) pending = { type: 'claim', move: null };
      else if (moves.length) choosing = true;
      else return;
      stopHint();
      selected = null;
      changed();
    },

    hint() {
      if (!vsComputer || !idle() || hinting) return;
      const request = {};
      hinting = request;
      hint = null;
      const current = () => hinting === request && !destroyed;
      bot.think(game.toJSON(), 'hint').then(
        answer => {
          if (!current()) return;
          hinting = null;
          if (answer?.type === 'move') {
            hint = { from: squareIndex(answer.move.from), to: squareIndex(answer.move.to) };
          }
          changed();
        },
        () => {
          if (!current()) return;
          hinting = null;
          changed();
        },
      );
      changed();
    },

    // Ask the computer again after it failed.
    retry() {
      if (busy() || !botFailed) return;
      botFailed = false;
      changed();
    },

    // Called often while a clock runs. Says whether the game has just ended.
    tick() {
      if (!flag()) return false;
      changed();
      return true;
    },

    // The clock as it should be saved, or null.
    clockState: () => clock?.state() ?? null,

    // Takes the times another tab has saved for this game.
    adoptClock(times) {
      clock?.adopt(times);
    },

    answer(value) {
      if (destroyed || !pending) return;
      if (flag()) {
        changed();
        return;
      }
      const question = pending;
      pending = null;
      selected = null;
      choosing = false;
      answers[question.type](value, question);
      promoting = null;
      changed();
    },

    destroy() {
      stopBot();
      clock?.stop();
      destroyed = true;
    },
  };

  // A restored game goes on from its saved time.
  if (clock && game.history().length && !over()) clock.start(game.position.turn);
  flag();
  think(); // a restored game may be waiting for the computer
  return controller;
}
