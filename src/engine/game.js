// One game: its history and its result.
import { squareIndex, squareName } from './squares.js';
import { START_FEN, parseFen, toFen } from './fen.js';
import { otherColor } from './attacks.js';
import { legalMoves, applyMove, inCheck } from './moves.js';
import { positionKey } from './repetition.js';
import { isDeadPosition, canPossiblyMate } from './dead.js';
import { claimReason, claimAfter } from './claims.js';
import { writeSave, readSave, readEnding } from './save.js';

// Screens and the computer player hold these objects, so they are read-only.
function sealed(position) {
  Object.freeze(position.board);
  return Object.freeze(position);
}

export class Game {
  #positions;
  #keys;
  #moves = [];
  #ending = null; // set by a resignation, a clock, or an agreed or claimed draw

  constructor(fen = START_FEN) {
    const start = sealed(parseFen(fen));
    this.#positions = [start];
    this.#keys = [positionKey(start)];
  }

  get position() {
    return this.#positions.at(-1);
  }

  history() {
    return this.#moves.slice();
  }

  // Every position the game has been in, as keys.
  positionKeys() {
    return new Set(this.#keys);
  }

  repetitions() {
    const current = this.#keys.at(-1);
    return this.#keys.filter(key => key === current).length;
  }

  status() {
    const check = inCheck(this.position);
    const ending = this.#ending ?? this.#automaticEnding(check);
    return ending
      ? { over: true, result: ending.result, reason: ending.reason, check }
      : { over: false, result: null, reason: null, check };
  }

  // The order matters: checkmate beats every automatic draw.
  #automaticEnding(check) {
    const { position } = this;
    const draw = reason => ({ result: 'draw', reason });
    if (legalMoves(position).length === 0) {
      return check
        ? { result: otherColor(position.turn), reason: 'checkmate' }
        : draw('stalemate');
    }
    if (isDeadPosition(position)) return draw('dead-position');
    if (this.repetitions() >= 5) return draw('fivefold');
    if (position.halfmove >= 150) return draw('seventyfive');
    return null;
  }

  legalMoves(from) {
    if (this.status().over) return [];
    if (from === undefined) return legalMoves(this.position);
    const square = squareIndex(from);
    return square === null ? [] : legalMoves(this.position, square);
  }

  #movesBetween(from, to) {
    const target = squareIndex(to);
    return this.legalMoves(from ?? null).filter(move => move.to === target);
  }

  needsPromotion(from, to) {
    return this.#movesBetween(from, to).some(move => move.promotion !== null);
  }

  // The legal move matching { from, to, promotion }, or null.
  #findMove({ from, to, promotion = null } = {}) {
    return this.#movesBetween(from, to).find(move => move.promotion === promotion) ?? null;
  }

  play(request) {
    const move = this.#findMove(request ?? {});
    if (move) this.#record(move);
    return move;
  }

  #record(move) {
    const next = sealed(applyMove(this.position, move));
    this.#moves.push(Object.freeze(move));
    this.#positions.push(next);
    this.#keys.push(positionKey(next));
  }

  // Reverses the last action: a result a player set, a move, or (for a draw
  // claimed with a move) both together.
  undo() {
    const ending = this.#ending;
    if (!ending && this.#moves.length === 0) return false;
    this.#ending = null;
    if (!ending || ending.withMove) {
      this.#moves.pop();
      this.#positions.pop();
      this.#keys.pop();
    }
    return true;
  }

  #end(result, reason, extra) {
    if (!this.status().over) this.#ending = { result, reason, ...extra };
    return this.status();
  }

  resign(color) {
    if (color !== 'w' && color !== 'b') throw new Error('resign needs "w" or "b"');
    const opponent = otherColor(color);
    const result = canPossiblyMate(this.position, opponent) ? opponent : 'draw';
    return this.#end(result, 'resignation');
  }

  // This colour's clock has run out. The other side wins unless it could never
  // checkmate.
  timeOut(color) {
    if (color !== 'w' && color !== 'b') throw new Error('timeOut needs "w" or "b"');
    const opponent = otherColor(color);
    const result = canPossiblyMate(this.position, opponent) ? opponent : 'draw';
    return this.#end(result, 'timeout');
  }

  agreeDraw() {
    return this.#end('draw', 'agreement');
  }

  // What the side to move may claim: now, or by playing one of `moves`.
  claimOptions() {
    if (this.status().over) return { now: null, moves: [] };
    return {
      now: claimReason(this.repetitions(), this.position.halfmove),
      moves: legalMoves(this.position)
        .filter(move => claimAfter(this.position, move, this.#keys) !== null),
    };
  }

  claimDraw(request) {
    const options = this.claimOptions();
    if (!request) return options.now ? this.#end('draw', options.now) : null;
    const move = this.#findMove(request);
    if (!move || !options.moves.some(m => m.from === move.from && m.to === move.to
      && m.promotion === move.promotion)) return null;
    const reason = claimAfter(this.position, move, this.#keys);
    this.#record(move);
    // A move that stalemates, say, has already ended the game by itself.
    return this.#end('draw', reason, { withMove: true });
  }

  toJSON() {
    return writeSave(toFen(this.#positions[0]), this.#moves, this.#ending);
  }

  // Rebuilds a saved game by replaying it. Throws if anything is wrong.
  static fromJSON(data) {
    const saved = readSave(data);
    const game = new Game(saved.start);
    for (const move of saved.moves) {
      if (!game.play(move)) throw new Error('Damaged saved game: illegal move ' + move.from + move.to);
    }
    game.#ending = readEnding(saved.ending, game);
    return game;
  }
}
