// One full study being read and played: its four parts, the learner's choices and
// the place to come back to. No screen code.
import {
  parseFen, applyMove, legalMoves, squareIndex, squareName, toSan, START_FEN,
} from '../engine/index.js';
import { findMove, uciOf } from './moves.js';
import { replay } from './study-check.js';
import { createDelay } from './delay.js';

const PARTS = ['ideas', 'moves', 'game', 'test'];
const REPLY_MS = 700;

const whole = (value, most) => (Number.isInteger(value) ? Math.max(0, Math.min(most, value)) : 0);
const indexes = (list, length) => new Set(Array.isArray(list)
  ? list.filter(i => Number.isInteger(i) && i >= 0 && i < length) : []);
const ends = uci => ({ from: squareIndex(uci.slice(0, 2)), to: squareIndex(uci.slice(2, 4)) });

// "1.d4", "d5", "2.Bf4": the names of a line of moves. A line that starts with
// Black's move says so: "1…d5".
function named(moves) {
  let position = parseFen(START_FEN);
  return moves.map((uci, ply) => {
    const move = findMove(position, uci);
    const san = toSan(position, move);
    position = applyMove(position, move);
    const number = Math.floor(ply / 2) + 1;
    return ply % 2 === 0 ? `${number}.${san}` : san;
  });
}

export function createStudy(study, {
  place, schedule, onChange = () => {}, onPlace = () => {}, onMiss = () => {},
  onDone = () => {}, askReply = null, alreadyDone = false,
} = {}) {
  const main = study.moves.main.map(node => node.move);
  const sideOf = id => study.moves.sides.find(side => side.id === id) ?? null;
  const gameLength = study.game.moves.length;
  const delay = createDelay(schedule);

  // Where the learner is; a saved place is believed only as far as it fits.
  const saved = place && typeof place === 'object' ? place : {};
  let part = PARTS.includes(saved.part) ? saved.part : 'ideas';
  let idea = whole(saved.idea, study.ideas.length - 1);
  const savedSide = sideOf(saved.side);
  let side = savedSide?.id ?? null;
  let ply = whole(saved.ply, savedSide ? savedSide.moves.length : main.length);
  if (side && ply === 0) side = null;
  const gameFar0 = whole(saved.gameFar, gameLength);
  let gameFar = gameFar0;
  let gamePly = Math.min(whole(saved.gamePly, gameLength), gameFar);
  let test = whole(saved.test, study.tests.length - 1);
  const answered = indexes(saved.answered, study.tests.length);
  const missed = indexes(saved.missed, study.tests.length);
  const seen = {
    ideas: saved.seen?.ideas === true || study.ideas.length === 1,
    moves: saved.seen?.moves === true,
  };

  let choice = null; // what happened to the last move chosen
  let selected = null; // a square name
  let tried = 0; // counts choices, so that a late reply can be told apart
  let finished = alreadyDone;
  let destroyed = false;

  const partDone = {
    ideas: () => seen.ideas,
    moves: () => seen.moves,
    game: () => gameFar === gameLength,
    test: () => answered.size === study.tests.length,
  };

  const keep = () => ({
    part, idea, side, ply, gamePly, gameFar, test,
    answered: [...answered], missed: [...missed], seen: { ...seen },
  });

  function changed() {
    onPlace(keep());
    if (!finished && PARTS.every(id => partDone[id]())) {
      finished = true;
      onDone();
    }
    onChange();
  }

  // The moves that lead to what is on the board, not counting a move being tried.
  function line() {
    if (part === 'ideas') return study.ideas[idea].line ?? [];
    if (part === 'moves') {
      if (!side) return main.slice(0, ply);
      const branch = sideOf(side);
      return [...main.slice(0, branch.at), ...branch.moves.slice(0, ply).map(node => node.move)];
    }
    if (part === 'game') return study.game.moves.slice(0, gamePly);
    const item = study.tests[test];
    return answered.has(test) ? [...item.line, item.answer] : item.line;
  }

  const position = () => replay(line()).at(-1);

  // The question being asked now, or null.
  function question() {
    if (part === 'game') {
      const ask = gamePly >= gameFar ? study.game.asks[gamePly] : undefined;
      return ask ? { ...ask, answer: study.game.moves[gamePly] } : null;
    }
    if (part === 'test') return answered.has(test) ? null : study.tests[test];
    return null;
  }

  function forget() {
    delay.stop();
    tried += 1;
    choice = null;
    selected = null;
  }

  function go(change) {
    if (destroyed) return;
    forget();
    change();
    if (part === 'ideas' && idea === study.ideas.length - 1) seen.ideas = true;
    if (part === 'moves' && !side && ply === main.length) seen.moves = true;
    if (part === 'game') gameFar = Math.max(gameFar, gamePly);
    changed();
  }

  function canNext() {
    if (part === 'ideas') return true;
    if (part === 'moves') return side ? ply < sideOf(side).moves.length : true;
    if (question()) return false;
    if (part === 'game') return true;
    return test < study.tests.length - 1;
  }

  const canBack = () => (part === 'ideas' ? idea > 0
    : part === 'moves' ? ply > 0 : part === 'game' ? gamePly > 0 : test > 0);

  // Taking the right move: by choosing it, or by asking to be shown.
  function solve(kind, why) {
    const at = part === 'game' ? gamePly : test;
    forget();
    if (part === 'game') {
      gamePly = at + 1;
      gameFar = Math.max(gameFar, gamePly);
    } else answered.add(at);
    choice = { kind, text: why };
    changed();
  }

  function miss() {
    if (part !== 'test' || missed.has(test)) return;
    missed.add(test);
    onMiss(test);
  }

  function attempt(uci) {
    const asked = question();
    if (!asked) return;
    if (uci === asked.answer) {
      solve('right', asked.why);
      return;
    }
    const before = position();
    const move = findMove(before, uci);
    const after = applyMove(before, move);
    const known = asked.tempting.find(other => other.move === uci);
    forget();
    const mine = tried;
    choice = {
      kind: known ? 'wrong' : 'other', text: known?.why ?? '', position: after, lastMove: ends(uci),
    };

    const answerBack = (reply) => {
      const back = findMove(after, reply);
      if (!back) return;
      choice = { ...choice, position: applyMove(after, back), lastMove: ends(reply), reply: toSan(after, back) };
    };

    // Whatever it was, the studied move was not found first time.
    miss();

    if (known) {
      if (known.reply) {
        delay.later(REPLY_MS, () => {
          answerBack(known.reply);
          onChange();
        });
      }
    } else if (askReply && legalMoves(after).length) {
      choice.kind = 'thinking';
      const done = (reply) => {
        if (destroyed || mine !== tried) return;
        choice = { ...choice, kind: 'other' };
        if (reply) answerBack(reply);
        onChange();
      };
      askReply([...line(), uci]).then(done, () => done(null));
    }
    changed();
  }

  const options = (name) => {
    if (!question() || choice?.position) return [];
    const from = squareIndex(name);
    return from === null ? [] : legalMoves(position(), from);
  };

  // A promotion here is always to a queen: no study asks for anything else.
  function reach(from, to) {
    const moves = options(from).filter(move => squareName(move.to) === to).map(uciOf);
    const uci = moves.find(name => name.length === 4 || name.endsWith('q'));
    if (uci) attempt(uci);
    return Boolean(uci);
  }

  function note() {
    if (part === 'ideas') return study.ideas[idea].say;
    if (part === 'moves') {
      if (!side) return ply === 0 ? study.moves.intro : study.moves.main[ply - 1].say;
      return sideOf(side).moves[ply - 1].say;
    }
    if (part === 'game') {
      if (gamePly === 0) return study.game.intro;
      return study.game.notes?.[gamePly - 1] ?? '';
    }
    return study.tests[test].say;
  }

  // The arrows and marks that go with what is being read.
  function drawing() {
    if (part === 'ideas') return study.ideas[idea];
    if (part !== 'moves' || ply === 0) return {};
    return side ? sideOf(side).moves[ply - 1] : study.moves.main[ply - 1];
  }

  function moveList() {
    if (part === 'moves') {
      const shown = side ? line() : main;
      // In a side line, the shared moves are listed too, and lead back to the main line.
      const branch = side ? sideOf(side) : null;
      const all = branch ? [...main.slice(0, branch.at), ...branch.moves.map(n => n.move)] : shown;
      return named(all).map((text, i) => {
        const inSide = Boolean(branch) && i >= branch.at;
        const at = inSide ? i - branch.at + 1 : i + 1;
        const current = branch ? inSide && at === ply : at === ply;
        return { text, side: inSide ? side : null, ply: at, current };
      });
    }
    if (part === 'game') {
      return named(study.game.moves.slice(0, gameFar))
        .map((text, i) => ({ text, side: null, ply: i + 1, current: i + 1 === gamePly }));
    }
    return [];
  }

  return {
    view() {
      const now = position();
      const moves = line();
      const asked = question();
      const targets = selected === null ? [] : [...new Set(options(selected).map(m => m.to))]
        .map(square => ({ square, capture: now.board[square] !== null }));
      const drawn = choice?.position ? {} : drawing();
      const branch = side ? sideOf(side) : null;
      const counts = {
        ideas: [idea + 1, study.ideas.length],
        moves: [ply, branch ? branch.moves.length : main.length],
        game: [gamePly, gameLength],
        test: [test + 1, study.tests.length],
      };
      return {
        part,
        parts: PARTS.map(id => ({ id, done: partDone[id]() })),
        finished,
        index: counts[part][0],
        total: counts[part][1],
        position: choice?.position ?? now,
        orientation: 'w',
        lastMove: choice?.lastMove ?? (moves.length && part !== 'ideas' ? ends(moves.at(-1)) : null),
        selected: selected === null ? null : squareIndex(selected),
        targets,
        marks: (drawn.marks ?? []).map(squareIndex),
        arrows: (drawn.arrows ?? []).map(pair => pair.map(squareIndex)),
        note: note(),
        side,
        sideTitle: branch?.title ?? null,
        sideEnd: Boolean(branch) && ply === branch.moves.length,
        sides: part === 'moves' && !side
          ? study.moves.sides.filter(other => other.at === ply).map(({ id, title }) => ({ id, title }))
          : [],
        allSides: study.moves.sides.map(({ id, title, at }) => ({ id, title, at })),
        moveList: moveList(),
        asking: Boolean(asked),
        toMove: now.turn,
        feedback: choice
          ? { kind: choice.kind, text: choice.text, reply: choice.reply ?? null } : null,
        canBack: canBack(),
        canNext: canNext(),
        canRetry: Boolean(choice?.position),
        canShow: Boolean(asked),
      };
    },

    openPart(id) {
      if (PARTS.includes(id)) go(() => { part = id; });
    },

    next() {
      if (destroyed || !canNext()) return;
      go(() => {
        if (part === 'ideas') {
          if (idea < study.ideas.length - 1) idea += 1;
          else part = 'moves';
        } else if (part === 'moves') {
          if (side) ply += 1;
          else if (ply < main.length) ply += 1;
          else part = 'game';
        } else if (part === 'game') {
          if (gamePly < gameLength) gamePly += 1;
          else part = 'test';
        } else test += 1;
      });
    },

    back() {
      if (destroyed || !canBack()) return;
      go(() => {
        if (part === 'ideas') idea -= 1;
        else if (part === 'moves') {
          ply -= 1;
          // Back past the first move of a side line returns to where it left.
          if (side && ply === 0) {
            ply = sideOf(side).at;
            side = null;
          }
        } else if (part === 'game') gamePly -= 1;
        else test -= 1;
      });
    },

    first() {
      go(() => {
        if (part === 'ideas') idea = 0;
        else if (part === 'moves') { side = null; ply = 0; } else if (part === 'game') gamePly = 0;
        else test = 0;
      });
    },

    // To the end of what can be seen: the model game stops at its next question.
    last() {
      go(() => {
        if (part === 'ideas') idea = study.ideas.length - 1;
        else if (part === 'moves') ply = side ? sideOf(side).moves.length : main.length;
        else if (part === 'game') gamePly = gameFar;
      });
    },

    openSide(id) {
      const branch = sideOf(id);
      if (branch) go(() => { part = 'moves'; side = id; ply = 1; });
    },

    goTo(to, at) {
      if (part === 'game') {
        go(() => { gamePly = Math.min(whole(at, gameLength), gameFar); });
        return;
      }
      if (part !== 'moves') return;
      const branch = to ? sideOf(to) : null;
      if (to && !branch) return;
      go(() => {
        side = branch?.id ?? null;
        ply = whole(at, branch ? branch.moves.length : main.length);
        if (side && ply === 0) side = null;
      });
    },

    movable: name => !destroyed && options(name).length > 0,

    tap(name) {
      if (destroyed) return;
      if (selected !== null && reach(selected, name)) return;
      selected = name !== selected && options(name).length ? name : null;
      onChange();
    },

    select(name) {
      if (destroyed || !options(name).length) return;
      selected = name;
      onChange();
    },

    drop(from, to) {
      if (destroyed || !options(from).length) return;
      if (to !== null && reach(from, to)) return;
      selected = from;
      onChange();
    },

    retry() {
      if (destroyed || !choice?.position) return;
      forget();
      onChange();
    },

    showAnswer() {
      const asked = question();
      if (destroyed || !asked) return;
      miss();
      solve('shown', asked.why);
    },

    destroy() {
      forget();
      destroyed = true;
    },
  };
}
