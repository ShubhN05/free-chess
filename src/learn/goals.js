// One practice task: what counts as right, what is refused, and the way to the answer.
import {
  parseFen, applyMove, legalMoves, pseudoMoves, inCheck, isSquareAttacked,
  squareIndex, squareName,
} from '../engine/index.js';
import { findMove, uciOf } from './moves.js';

const isWhite = piece => piece === piece.toUpperCase();
const no = reason => ({ ok: false, reason });

// The enemy piece that attacks `square`, or null.
function guardOf(board, square, mover) {
  const enemy = mover === 'w' ? 'b' : 'w';
  const isEnemy = piece => Boolean(piece) && isWhite(piece) === (enemy === 'w');
  const blocker = mover === 'w' ? 'P' : 'p';
  return board.find((piece, from) => isEnemy(piece) && isSquareAttacked(
    // Only this piece may attack; the other enemy pieces still block its lines.
    board.map((other, s) => (s !== from && isEnemy(other) ? blocker : other)), square, enemy,
  )) ?? null;
}

// Move one piece to every star. The same side moves each time.
function stars(task, start) {
  const first = () => ({ position: start, at: squareIndex(task.piece), left: [...task.stars] });
  let state = first();

  // The state after a move, or the piece that forbids it.
  function step({ position, left }, move) {
    const after = applyMove(position, move);
    const guard = guardOf(after.board, move.to, position.turn);
    if (guard) return { guard };
    return {
      next: {
        position: { ...after, turn: position.turn, ep: null },
        at: move.to,
        left: left.filter(name => name !== squareName(move.to)),
      },
    };
  }

  const options = ({ position, at }) => pseudoMoves(position, at);

  // The shortest way to collect every remaining star.
  function search() {
    const keyOf = ({ position, at, left }) =>
      `${position.board.map(p => p ?? '.').join('')} ${at} ${left.join()}`;
    const queue = [{ state, path: [] }];
    const seen = new Set([keyOf(state)]);
    for (let i = 0; i < queue.length; i++) {
      const { state: now, path } = queue[i];
      for (const move of options(now)) {
        const { next } = step(now, move);
        if (!next || seen.has(keyOf(next))) continue;
        const found = [...path, uciOf(move)];
        if (next.left.length === 0) return found;
        seen.add(keyOf(next));
        queue.push({ state: next, path: found });
      }
    }
    return [];
  }

  return {
    position: () => state.position,
    remaining: () => [...state.left],
    done: () => state.left.length === 0,
    movesFrom: from => (from === state.at ? options(state).map(uciOf) : []),
    move(uci) {
      const move = options(state).find(option => uciOf(option) === uci);
      if (!move) return no('illegal');
      const { next, guard } = step(state, move);
      if (!next) return { ...no('guarded'), guard };
      state = next;
      return { ok: true, after: next.position };
    },
    solve: search,
    reset() { state = first(); },
  };
}

// What the "make a move on a real board" goals share.
function movesGoal(judge) {
  return (task, start, tools) => {
    const kind = judge(task, start, tools);
    return {
      remaining: () => [],
      movesFrom: from => legalMoves(kind.position(), from).map(uciOf),
      ...kind,
      move(uci) {
        const move = findMove(kind.position(), uci);
        return move ? kind.play(move, uci) : no('illegal');
      },
    };
  };
}

const oneMove = movesGoal((task, start) => {
  let position = start;
  let finished = false;
  return {
    position: () => position,
    done: () => finished,
    play(move, uci) {
      if (!task.accept.includes(uci)) return no('not-it');
      position = applyMove(position, move);
      finished = true;
      return { ok: true, after: position };
    },
    solve: () => (finished ? [] : [task.accept[0]]),
    reset() { position = start; finished = false; },
  };
});

const isMate = position => inCheck(position) && legalMoves(position).length === 0;
const isStalemate = position => !inCheck(position) && legalMoves(position).length === 0;
const matingMove = position =>
  legalMoves(position).find(move => isMate(applyMove(position, move))) ?? null;

// Whether every reply from here still allows checkmate in one.
function cannotEscape(position) {
  const replies = legalMoves(position);
  return replies.length > 0
    && replies.every(reply => matingMove(applyMove(position, reply)) !== null);
}

const mate = movesGoal((task, start, { random }) => {
  let position = start;
  let left = task.moves; // moves the learner still has
  let finished = false;
  return {
    position: () => position,
    done: () => finished,
    play(move) {
      const after = applyMove(position, move);
      if (isMate(after)) {
        position = after;
        finished = true;
        return { ok: true, after };
      }
      if (isStalemate(after)) return no('stalemate');
      if (left < 2 || !cannotEscape(after)) return no('not-it');
      const replies = legalMoves(after);
      const reply = replies[Math.floor(random() * replies.length)];
      position = applyMove(after, reply);
      left -= 1;
      return { ok: true, after, reply: uciOf(reply) };
    },
    solve() {
      if (finished) return [];
      const move = matingMove(position)
        ?? (left < 2 ? null : legalMoves(position)
          .find(option => cannotEscape(applyMove(position, option))));
      return move ? [uciOf(move)] : [];
    },
    reset() { position = start; left = task.moves; finished = false; },
  };
});

// Play the moves of a line; the other side's moves are played for you.
const line = movesGoal((task, start) => {
  let position;
  let index;
  function advance() {
    position = applyMove(position, findMove(position, task.line[index]));
    index += 1;
  }
  function reset() {
    position = start;
    index = 0;
    if (position.turn !== task.side) advance();
  }
  reset();
  return {
    position: () => position,
    done: () => index >= task.line.length,
    play(move, uci) {
      if (uci !== task.line[index]) return no('not-it');
      advance();
      const after = position;
      if (index >= task.line.length || position.turn === task.side) return { ok: true, after };
      const reply = task.line[index];
      advance();
      return { ok: true, after, reply };
    },
    solve: () => task.line.slice(index).filter((_, i) => i % 2 === 0),
    reset,
  };
});

// Tap the named squares, in any order.
function tap(task, start) {
  let left = [...task.squares];
  return {
    position: () => start,
    remaining: () => [...left],
    done: () => left.length === 0,
    movesFrom: () => [],
    move: () => no('illegal'),
    tap(square) {
      if (!left.includes(square)) return no('not-it');
      left = left.filter(name => name !== square);
      return { ok: true };
    },
    solve: () => [...left],
    reset() { left = [...task.squares]; },
  };
}

const KINDS = { stars, move: oneMove, mate, line, tap };

export function createTry(task, { random = Math.random } = {}) {
  const kind = KINDS[task.goal](task, parseFen(task.fen), { random });
  const isTap = task.goal === 'tap';
  let wrong = 0;

  // Nothing happens after the task is done, and only the right sort of answer counts.
  function attempt(wanted, answer) {
    if (kind.done() || wanted !== isTap) return no('illegal');
    const result = answer();
    if (!result.ok) wrong += 1;
    return result;
  }

  return {
    position: () => kind.position(),
    get remaining() { return kind.remaining(); },
    get wrong() { return wrong; },
    done: () => kind.done(),
    movesFrom: square => (kind.done() ? [] : kind.movesFrom(squareIndex(square))),
    move: uci => attempt(false, () => kind.move(uci)),
    tap: square => attempt(true, () => kind.tap(square)),
    solve: () => (kind.done() ? [] : kind.solve()),
    hint() {
      const [next] = kind.done() ? [] : kind.solve();
      if (!next) return null;
      return isTap ? { square: next } : { from: next.slice(0, 2), to: next.slice(2, 4) };
    },
    reset() { kind.reset(); wrong = 0; },
  };
}
