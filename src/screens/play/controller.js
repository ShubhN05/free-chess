// What each tap, drag and button does during a game. No screen code here.
import { squareName } from '../../engine/index.js';

const PROMOTIONS = ['Q', 'R', 'B', 'N'];
const named = ({ from, to }) => ({ from: squareName(from), to: squareName(to) });

export function createPlayController({
  game, autoFlip = false, flipped = false, onChange = () => {},
}) {
  let selected = null;
  let pending = null; // a question waiting for an answer
  let promoting = null; // the move waiting for a promotion choice
  let choosing = false; // picking the move for a draw claim
  let destroyed = false;

  const over = () => game.status().over;
  const busy = () => destroyed || pending !== null;
  const idle = () => !busy() && !over();
  const changed = () => onChange();

  // The moves that may be made right now.
  const available = () => (choosing ? game.claimOptions().moves : game.legalMoves());
  const movable = square => idle() && available().some(move => move.from === square);

  function targets() {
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

  function moved() {
    selected = null;
    if (autoFlip) flipped = false;
  }

  function attempt(from, to) {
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
    if (!idle()) return;
    selected = null;
    choosing = false;
    pending = question;
    changed();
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

  return {
    game,

    view() {
      const { board, turn } = game.position;
      const status = game.status();
      const last = game.history().at(-1);
      const options = game.claimOptions();
      const base = autoFlip ? turn : 'w';
      let claim = options.now || options.moves.length ? 'available' : 'none';
      if (choosing) claim = 'choosing';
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
        canUndo: game.history().length > 0 || status.over,
        autoFlip,
        flipped,
      };
    },

    canDrag: movable,

    tap(square) {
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
      if (!movable(from)) return;
      selected = from;
      if (to !== null && reaches(to)) attempt(from, to);
      changed();
    },

    undo() {
      if (busy() || !game.undo()) return;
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
      ask({ type: 'resign', color: game.position.turn });
    },

    offerDraw() {
      ask({ type: 'draw-offer', by: game.position.turn });
    },

    claim() {
      if (!idle()) return;
      const { now, moves } = game.claimOptions();
      if (choosing) choosing = false;
      else if (now) pending = { type: 'claim', move: null };
      else if (moves.length) choosing = true;
      else return;
      selected = null;
      changed();
    },

    answer(value) {
      if (destroyed || !pending) return;
      const question = pending;
      pending = null;
      selected = null;
      choosing = false;
      answers[question.type](value, question);
      promoting = null;
      changed();
    },

    destroy() {
      destroyed = true;
    },
  };
}
