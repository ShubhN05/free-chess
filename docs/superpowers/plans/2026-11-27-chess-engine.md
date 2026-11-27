# Free Chess, Stage 1: Chess Rules Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## In simple words

This stage builds the **brain** of the website: the code that knows every chess rule. It has no screen yet. At the end, automatic tests prove the rules are correct.

| Task | What gets built |
|---|---|
| 1 | The project folder, board squares, and reading a position |
| 2 | How each piece moves |
| 3 | Check, castling, en passant, promotion, and the big move-count test |
| 4 | Draw positions: too few pieces, blocked pawns, "same position" |
| 5 | A full game: checkmate, stalemate, automatic draws, undo, resign |
| 6 | Claiming a draw |
| 7 | Move names (like Nf3), saving a game, and the notes file |

Later plans, one for each stage: 2) 2D board and friend game, 3) computer player, 4) Learn, Rules and Rankings, 5) 3D board, themes and home page. Publishing happens only when you say yes.

---

**Goal:** A tested, screen-free chess rules engine in `chess/src/engine/`.

**Architecture:** Positions are plain immutable objects; small modules each do one job (FEN, attacks, moves, draws, notation). A `Game` class holds the history and decides results. Screens and the computer player import only from `src/engine/index.js`.

**Tech Stack:** JavaScript ES modules, Node 24 built-in test runner (`node:test`, `node:assert/strict`). No npm packages, no build step.

**Spec:** `docs/superpowers/specs/2026-11-27-chess-website-design.md` (paths in this plan are relative to `D:\Social_data\chess`).

## Global Constraints

- All our own code: no chess.js, no Stockfish, no framework, no npm dependencies.
- Standard FIDE Laws of Chess. "Any wrong chess rule" counts as failure.
- `engine/` knows nothing about the screen or themes: no `document`, `window` or `localStorage`.
- Architecture style: each part in its own folder and file; no one big file.
- The site must never call a draw while a checkmate is still possible.
- Lessons may use boards with only a few pieces, even without kings.
- Licence: MIT, `Copyright (c) 2026 ShubhN05`. Site name: **Free Chess**.
- Commits stay local. No GitHub repo and no push until the owner says yes.

## Review Focus

1. A damaged saved game: `Game.fromJSON` throws an `Error` (the screen can then start fresh); it never returns a half-loaded game. Task 7.
2. A badly formed position text: `parseFen` throws an `Error`. Task 1.
3. A move that arrives after the game ended (double tap, late computer reply): `play` returns `null`, nothing changes. Task 5.
4. Undo after resigning or a claimed draw: the game is active again and repetition counts are right. Tasks 5 and 6.
5. Nonsense move input (`'i9'`, same square twice, empty square): `play` returns `null`, no crash. Task 5.

## File Structure

| File | One job |
|---|---|
| `src/engine/squares.js` | Square numbers and names |
| `src/engine/fen.js` | Position to and from text |
| `src/engine/attacks.js` | Which squares are attacked |
| `src/engine/pseudo.js` | How pieces move, ignoring king safety |
| `src/engine/moves.js` | Applying moves and filtering to legal ones |
| `src/engine/perft.js` | Counting move sequences for tests |
| `src/engine/repetition.js` | The "same position" key |
| `src/engine/dead.js` | Dead positions and "can this side still mate" |
| `src/engine/game.js` | Game history and results |
| `src/engine/claims.js` | Draw claims |
| `src/engine/san.js` | Move names |
| `src/engine/index.js` | The only file other folders import |

## Shared types

```js
// square: integer 0..63, a1 = 0, b1 = 1, h1 = 7, a8 = 56, h8 = 63
// piece:  'P','N','B','R','Q','K' (white), lowercase (black)
// Position (never mutated):
{ board: Array(64) /* piece | null */, turn: 'w' | 'b',
  castling: '' /* subset of 'KQkq', in that order */,
  ep: null /* or square */, halfmove: 0, fullmove: 1 }
// Move:
{ from, to, piece, captured: null /* or piece */, promotion: null /* or 'Q','R','B','N' */,
  flag: 'normal' | 'double' | 'enpassant' | 'castle-k' | 'castle-q' }
// Status:
{ over: false, result: null /* 'w' | 'b' | 'draw' */,
  reason: null /* 'checkmate','stalemate','dead-position','fivefold','seventyfive',
                  'threefold','fifty','agreement','resignation' */,
  check: false }
```

---

### Task 1: Project, squares and FEN

**Files:**
- Create: `package.json`, `.gitignore`, `LICENSE`, `src/engine/squares.js`, `src/engine/fen.js`
- Test: `tests/engine/fen.test.js`

**Interfaces:**
- Produces: `squareIndex(name: string): number | null`, `squareName(square: number): string`, `fileOf(square): number`, `rankOf(square): number` (both 0..7); `START_FEN: string`, `parseFen(fen: string): Position` (accepts 4 or 6 fields; missing counters are 0 and 1; kings not required), `toFen(position): string` (6 fields).
- `parseFen` throws if either side has more than one king or any pawn stands on rank 1 or 8. It drops any castling letter whose king and rook are not both on their home squares.

- [ ] **Step 1: Set up the repository**

Run `git init -b main` in `D:\Social_data\chess`. `package.json`: `{"name":"free-chess","private":true,"type":"module","scripts":{"test":"node --test \"tests/**/*.test.js\""}}`. `.gitignore`: `node_modules/`. `LICENSE`: standard MIT text with the copyright line above.

- [ ] **Step 2: Write the failing tests**

```js
test('square names', () => {
  assert.equal(squareIndex('a1'), 0);
  assert.equal(squareIndex('h8'), 63);
  assert.equal(squareName(28), 'e4');
  assert.equal(squareIndex('i9'), null);
});
test('start position round trip', () => {
  const p = parseFen(START_FEN);
  assert.equal(p.board[squareIndex('e1')], 'K');
  assert.equal(p.board[squareIndex('d8')], 'q');
  assert.equal(p.castling, 'KQkq');
  assert.equal(toFen(p), START_FEN);
});
test('four fields and no kings are accepted', () => {
  const p = parseFen('8/8/8/8/3N4/8/8/8 w - -');
  assert.equal(p.halfmove, 0);
  assert.equal(p.fullmove, 1);
});
test('bad text throws', () => {
  for (const bad of ['', 'hello', '8/8/8 w - -', '9/8/8/8/8/8/8/8 w - -',
    'x7/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/8 x - -', '8/8/8/8/8/8/8/8 w - z9',
    'k6k/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/K6K w - -',
    'P7/8/8/8/8/8/8/8 w - -', '8/8/8/8/8/8/8/p7 b - -'])
    assert.throws(() => parseFen(bad), Error, bad);
});
test('impossible castling letters are dropped', () => {
  assert.equal(parseFen('4k3/8/8/8/8/8/8/4K3 w KQkq -').castling, '');
  assert.equal(parseFen('r3k3/8/8/8/8/8/8/4K2R w KQkq -').castling, 'Kq');
});
```

- [ ] **Step 3: Run `npm test`.** Expected: FAIL, modules not found.
- [ ] **Step 4: Implement both modules** to the signatures above.
- [ ] **Step 5: Run `npm test`.** Expected: all PASS.
- [ ] **Step 6: Commit** all new files and `docs/`, `design/`: `git commit -m "feat(engine): project setup, squares and FEN"`

---

### Task 2: How pieces move

**Files:**
- Create: `src/engine/attacks.js`, `src/engine/pseudo.js`
- Test: `tests/engine/pseudo.test.js`

**Interfaces:**
- Consumes: Task 1.
- Produces: `isSquareAttacked(board, square, byColor): boolean`, `findKing(board, color): number | null`; `pseudoMoves(position, from?: number): Move[]` for the side to move. It includes double pawn steps, en passant, all four promotions and castling (castling only when the squares between are empty, king and rook are on home squares, the right exists, and the king's start, crossed and end squares are not attacked).

- [ ] **Step 1: Write the failing tests.** Helper `targets(fen, from)` returns sorted unique target names.

```js
test('lone pieces on a lesson board', () => {
  assert.equal(targets('8/8/8/8/3N4/8/8/8 w - -', 'd4').length, 8);
  assert.equal(targets('8/8/8/8/3R4/8/8/8 w - -', 'd4').length, 14);
  assert.equal(targets('8/8/8/8/3B4/8/8/8 w - -', 'd4').length, 13);
  assert.equal(targets('8/8/8/8/3Q4/8/8/8 w - -', 'd4').length, 27);
  assert.equal(targets('8/8/8/8/3K4/8/8/8 w - -', 'd4').length, 8);
  assert.deepEqual(targets('8/8/8/8/8/8/3P4/8 w - -', 'd2'), ['d3', 'd4']);
});
test('pawn blocked and capturing', () => {
  assert.deepEqual(targets('8/8/8/8/8/2pnp3/3P4/8 w - -', 'd2'), ['c3', 'e3']);
});
test('no castling through an attacked square', () => {
  const t = targets('5rk1/8/8/8/8/8/8/R3K2R w KQ -', 'e1');
  assert.ok(t.includes('c1'));
  assert.ok(!t.includes('g1'));
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Walk the board by file and rank offsets so moves never wrap round the edge.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(engine): piece movement and attacks`

---

### Task 3: Legal moves and perft

**Files:**
- Create: `src/engine/moves.js`, `src/engine/perft.js`
- Test: `tests/engine/moves.test.js`, `tests/engine/perft.test.js`

**Interfaces:**
- Consumes: Tasks 1 and 2.
- Produces: `applyMove(position, move): Position`; `legalMoves(position, from?: number): Move[]` (if the side to move has no king, every pseudo move is legal); `inCheck(position): boolean` (false without a king); `perft(position, depth: number): number`.
- `applyMove` rules: castling right is lost when that king or rook moves, or that rook is captured; `ep` is set after every double step (the square passed over); `halfmove` resets on a pawn move or capture; `fullmove` rises after Black.

- [ ] **Step 1: Write the failing tests.** `play(fen, 'a1a8')` is a test helper that finds the legal move and applies it.

```js
test('en passant that exposes the king is illegal', () => {
  const p = parseFen('8/8/8/8/k2Pp2Q/8/8/4K3 b - d3 0 1');
  assert.ok(!legalMoves(p).some(m => m.flag === 'enpassant'));
});
test('en passant removes the passed pawn', () => {
  const after = play('8/8/8/8/3Pp3/8/8/k3K3 b - d3 0 1', 'e4d3');
  assert.equal(after.board[squareIndex('d4')], null);
  assert.equal(after.board[squareIndex('d3')], 'p');
});
test('capturing a rook removes its castling right', () => {
  assert.equal(play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'a1a8').castling, 'Kk');
});
test('castling moves the rook too', () => {
  const after = play('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1');
  assert.equal(after.board[squareIndex('f1')], 'R');
  assert.equal(after.board[squareIndex('h1')], null);
  assert.equal(after.castling, 'kq');
});
test('position is not mutated', () => {
  const p = parseFen(START_FEN);
  applyMove(p, legalMoves(p)[0]);
  assert.equal(toFen(p), START_FEN);
});
```

`perft.test.js`: one test per row, asserting each depth. These match chessprogramming.org "Perft Results".

| FEN | depth 1, 2, 3, ... |
|---|---|
| `START_FEN` | 20, 400, 8902, 197281, 4865609 |
| `r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -` | 48, 2039, 97862 |
| `8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1` | 14, 191, 2812, 43238, 674624 |
| `r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1` | 6, 264, 9467, 422333 |
| `rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8` | 44, 1486, 62379 |

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement.** A pseudo move is legal when, after applying it, the mover's king is not attacked.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS. If a count differs, print the count per first move to find the wrong rule; never change the expected number.
- [ ] **Step 5: Commit** `feat(engine): legal moves, special moves and perft`

---

### Task 4: Same position and dead positions

**Files:**
- Create: `src/engine/repetition.js`, `src/engine/dead.js`
- Test: `tests/engine/draws.test.js`

**Interfaces:**
- Consumes: Tasks 1 to 3.
- Produces: `positionKey(position): string` (pieces, turn, castling, and the `ep` square only if a legal en passant capture exists; move counters excluded); `isDeadPosition(position): boolean` (false if either king is missing); `canPossiblyMate(position, color): boolean`.

**`isDeadPosition` is true only in these cases:**
1. Only kings; or kings plus exactly one knight or bishop.
2. Only kings and bishops, all bishops on one square colour.
3. Only kings and pawns, and: every pawn has a pawn directly in front of it; no pawn can capture a pawn; no legal en passant exists; and for each king, flood-filling from its square (through squares with no pawn that no enemy pawn attacks, ignoring the other king) finds no adjacent enemy pawn that is undefended by its own pawns.

**`canPossiblyMate(position, color)`:**
- Has a pawn, rook or queen: true. Only a king: false.
- Exactly one knight and no bishop: true only if the opponent has a piece other than king and queens.
- Only bishops: true if its bishops are on both colours; otherwise true only if the board has a pawn or knight, or a bishop on the other colour.
- Anything else: true.

- [ ] **Step 1: Write the failing tests**

```js
const dead = f => isDeadPosition(parseFen(f));
const key = f => positionKey(parseFen(f));
test('dead positions', () => {
  for (const f of ['8/8/4k3/8/8/4K3/8/8 w - -', '8/8/4k3/8/8/4K3/8/5B2 w - -',
    '8/8/4k3/8/8/4K3/8/6N1 w - -', '8/8/4k3/8/8/3BK3/8/5B2 w - -',
    '2b5/8/4k3/8/8/4K3/8/5B2 w - -', '4k3/8/8/p1p1p1p1/P1P1P1P1/8/8/4K3 w - -'])
    assert.equal(dead(f), true, f);
});
test('mate still possible', () => {
  for (const f of ['5b2/8/4k3/8/8/4K3/8/5B2 w - -', '6n1/8/4k3/8/8/4K3/8/6N1 w - -',
    '8/8/4k3/8/8/4K3/8/5NN1 w - -', '8/8/4k3/8/8/4K3/8/7R w - -',
    '8/8/4k3/8/8/4K3/4P3/8 w - -',
    '4k3/8/8/p1p5/P1P5/8/8/4K3 w - -',            // king can walk round
    '4k3/8/8/1pp5/1PP5/8/8/4K3 w - -',            // pawn capture available
    '4k3/8/8/p1p1p1p1/P1P1P1P1/8/8/2B1K3 w - -',  // bishop present
    '4k3/8/8/p1p1p1p1/P1P1P1P1/8/7P/4K3 w - -'])  // free pawn
    assert.equal(dead(f), false, f);
});
test('who can still mate', () => {
  const can = (f, c) => canPossiblyMate(parseFen(f), c);
  assert.equal(can('4k3/8/8/8/8/8/4P3/4K3 w - -', 'b'), false);
  assert.equal(can('4k3/8/8/8/8/8/4P3/4K3 w - -', 'w'), true);
  assert.equal(can('3qk3/8/8/8/8/8/8/4K1N1 w - -', 'w'), false);
  assert.equal(can('3rk3/8/8/8/8/8/8/4K1N1 w - -', 'w'), true);
  assert.equal(can('3rk3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
  assert.equal(can('3qk3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
  assert.equal(can('3nk3/8/8/8/8/8/8/4KB2 w - -', 'w'), true);
  assert.equal(can('4k3/8/8/8/8/8/8/4KB2 w - -', 'w'), false);
});
test('en passant counts only when legal', () => {
  const pinned = '8/8/8/8/k2Pp2Q/8/8/4K3 b - ';
  assert.equal(key(pinned + 'd3'), key(pinned + '-'));
  const free = '8/8/8/8/3Pp3/8/8/k3K3 b - ';
  assert.notEqual(key(free + 'd3'), key(free + '-'));
  const alone = '8/8/8/8/3P4/8/8/k3K3 b - ';
  assert.equal(key(alone + 'd3'), key(alone + '-'));
});
test('turn and castling change the key, counters do not', () => {
  assert.notEqual(key('4k3/8/8/8/8/8/8/4K2R w K -'), key('4k3/8/8/8/8/8/8/4K2R b K -'));
  assert.notEqual(key('4k3/8/8/8/8/8/8/4K2R w K -'), key('4k3/8/8/8/8/8/8/4K2R w - -'));
  assert.equal(key('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), key('4k3/8/8/8/8/8/8/4K2R w K - 30 40'));
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement** to the rules above.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(engine): position key and dead positions`

---

### Task 5: The game

**Files:**
- Create: `src/engine/game.js`
- Test: `tests/engine/game.test.js`

**Interfaces:**
- Consumes: Tasks 1 to 4.
- Produces `class Game`:
  - `constructor(fen = START_FEN)`
  - `get position(): Position`, `status(): Status`, `history(): Move[]` (a copy)
  - `legalMoves(from?: string): Move[]` (empty when the game is over)
  - `needsPromotion(from: string, to: string): boolean`
  - `play({ from: string, to: string, promotion?: string }): Move | null` (`null`, with nothing changed, if illegal, over, a needed promotion is missing, the promotion is not `'Q'`, `'R'`, `'B'` or `'N'`, or one is given for a move that does not promote)
  - `undo(): boolean` (removes the last move and any ending; if there are no moves but an ending, removes the ending; else `false`)
  - `resign(color: 'w' | 'b'): Status` (other side wins if `canPossiblyMate` for it, else draw)
  - `agreeDraw(): Status`
  - `repetitions(): number` (times the current position has appeared)
- After a move, check in this order: checkmate, stalemate, dead position, fivefold (count 5 or more), seventy-five (`halfmove >= 150`). A starting FEN is judged the same way. `resign` and `agreeDraw` do nothing once the game is over.

- [ ] **Step 1: Write the failing tests.** Helper `run(game, 'g1f3 g8f6')` plays each move and asserts it was accepted.

```js
const SHUFFLE = 'g1f3 g8f6 f3g1 f6g8';
test('checkmate', () => {
  const g = new Game(); run(g, 'f2f3 e7e5 g2g4 d8h4');
  assert.deepEqual(g.status(), { over: true, result: 'b', reason: 'checkmate', check: true });
});
test('stalemate', () => {
  assert.equal(new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status().reason, 'stalemate');
});
test('promotion waits for a choice', () => {
  const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(g.needsPromotion('a7', 'a8'), true);
  assert.equal(g.play({ from: 'a7', to: 'a8' }), null);
  assert.equal(toFen(g.position), '8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(g.play({ from: 'a7', to: 'a8', promotion: 'K' }), null);
  assert.equal(new Game().play({ from: 'e2', to: 'e4', promotion: 'Q' }), null);
  assert.equal(g.play({ from: 'a7', to: 'a8', promotion: 'N' }).promotion, 'N');
});
test('nonsense input is refused', () => {
  const g = new Game();
  for (const [from, to] of [['i9', 'a1'], ['e2', 'e2'], ['e4', 'e5'], ['e7', 'e5']])
    assert.equal(g.play({ from, to }), null);
  assert.equal(g.history().length, 0);
});
test('nothing moves after the end', () => {
  const g = new Game(); g.resign('w');
  assert.equal(g.play({ from: 'e2', to: 'e4' }), null);
  assert.equal(g.legalMoves().length, 0);
  assert.equal(g.agreeDraw().reason, 'resignation');
  assert.equal(g.undo(), true);
  assert.equal(g.status().over, false);
});
test('resigning against a lone king is a draw', () => {
  const g = new Game('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');
  assert.equal(g.resign('w').result, 'draw');
  g.undo();
  assert.equal(g.resign('b').result, 'w');
});
test('fivefold is automatic, threefold is not', () => {
  const g = new Game(); run(g, SHUFFLE + ' ' + SHUFFLE);
  assert.equal(g.repetitions(), 3);
  assert.equal(g.status().over, false);
  run(g, SHUFFLE + ' ' + SHUFFLE);
  assert.equal(g.status().reason, 'fivefold');
});
test('undo restores repetition count', () => {
  const g = new Game(); run(g, SHUFFLE);
  assert.equal(g.repetitions(), 2);
  g.undo();
  assert.equal(g.repetitions(), 1);
});
test('lost castling right makes a different position', () => {
  const g = new Game('4k3/8/8/8/8/8/8/4K2R w K - 0 1');
  run(g, 'h1g1 e8d8 g1h1 d8e8');
  assert.equal(g.repetitions(), 1);
});
test('75 moves, and checkmate wins over it', () => {
  const fen = 'k7/8/1K6/8/8/8/8/7R w - - 149 100';
  const a = new Game(fen); run(a, 'h1h2');
  assert.equal(a.status().reason, 'seventyfive');
  const b = new Game(fen); run(b, 'h1h8');
  assert.deepEqual([b.status().reason, b.status().result], ['checkmate', 'w']);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Keep arrays of positions and keys so undo is a pop.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(engine): game results, undo and resigning`

---

### Task 6: Draw claims

**Files:**
- Create: `src/engine/claims.js`
- Modify: `src/engine/game.js` (add the two methods, delegating to `claims.js`)
- Test: `tests/engine/claims.test.js`

**Interfaces:**
- Consumes: `Game` from Task 5.
- Produces:
  - `game.claimOptions(): { now: 'threefold' | 'fifty' | null, moves: Move[] }` for the side to move. `moves` are legal moves after which the claim would be correct and which do not give checkmate. Both empty when the game is over.
  - `game.claimDraw(move?: { from, to, promotion? }): Status | null`. Without a move, needs `now`. With a move, it must be in `moves`; it is recorded in the history and the game ends as a draw. `null`, nothing changed, if the claim is not correct.
- Threefold: the position key has appeared 3 or more times. Fifty: `halfmove >= 100`. If both apply, report `'threefold'`.

- [ ] **Step 1: Write the failing tests** (same `run` helper)

```js
test('claim with the next move, then now', () => {
  const g = new Game(); run(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  const o = g.claimOptions();
  assert.equal(o.now, null);
  assert.deepEqual(o.moves.map(m => squareName(m.from) + squareName(m.to)), ['f6g8']);
  assert.equal(g.claimDraw(), null);
  assert.equal(g.claimDraw({ from: 'e7', to: 'e5' }), null);
  assert.equal(g.claimDraw({ from: 'f6', to: 'g8' }).reason, 'threefold');
  assert.equal(g.history().length, 8);
  g.undo();
  assert.equal(g.status().over, false);
  run(g, 'f6g8');
  assert.equal(g.claimOptions().now, 'threefold');
  assert.equal(g.claimDraw().result, 'draw');
});
test('fifty moves: a mating move cannot be claimed', () => {
  const g = new Game('k7/8/1K6/8/8/8/8/7R w - - 99 80');
  const names = g.claimOptions().moves.map(m => squareName(m.from) + squareName(m.to));
  assert.ok(names.includes('h1h2'));
  assert.ok(!names.includes('h1h8'));
  assert.equal(new Game('k7/8/1K6/8/8/8/8/7R w - - 100 80').claimOptions().now, 'fifty');
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(engine): draw claims`

---

### Task 7: Move names, saving and public API

**Files:**
- Create: `src/engine/san.js`, `src/engine/index.js`, `README.md`
- Modify: `src/engine/game.js`
- Test: `tests/engine/san.test.js`, `tests/engine/save.test.js`

**Interfaces:**
- Consumes: Tasks 1 to 6.
- Produces: `toSan(position, move): string` (position before the move; `x`, file/rank disambiguation, `=Q`, `O-O`, `O-O-O`, `+`, `#`; disambiguation counts only `legalMoves`, so a pinned piece is ignored); `game.toJSON(): { version: 1, start: string, moves: string[], ending: null | { result, reason } }` (moves like `'e2e4'`, `'a7a8q'`); `static Game.fromJSON(data): Game`, throwing `Error` on any wrong version, bad FEN, illegal move or unknown ending. Each saved move must match `/^[a-h][1-8][a-h][1-8][qrbn]?$/`; the lowercase fifth letter appears exactly on promotion moves and is turned into uppercase before `play`. `index.js` re-exports `Game`, `START_FEN`, `parseFen`, `toFen`, `squareIndex`, `squareName`, `fileOf`, `rankOf`, `legalMoves`, `applyMove`, `inCheck`, `isDeadPosition`, `canPossiblyMate`, `positionKey`, `toSan`.

- [ ] **Step 1: Write the failing tests**

```js
const san = (fen, from, to, promotion) => {
  const p = parseFen(fen);
  return toSan(p, legalMoves(p, squareIndex(from)).find(m =>
    m.to === squareIndex(to) && (!promotion || m.promotion === promotion)));
};
test('move names', () => {
  assert.equal(san(START_FEN, 'g1', 'f3'), 'Nf3');
  assert.equal(san(START_FEN, 'e2', 'e4'), 'e4');
  assert.equal(san('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -', 'e1', 'g1'), 'O-O');
  assert.equal(san('4k3/8/8/8/8/5N2/8/1N2K3 w - -', 'b1', 'd2'), 'Nbd2');
  assert.equal(san('4k3/1b6/8/8/8/5N2/8/1N5K w - -', 'b1', 'd2'), 'Nd2'); // f3 is pinned
  assert.equal(san('8/P6k/8/8/8/8/8/K7 w - -', 'a7', 'a8', 'Q'), 'a8=Q');
  assert.equal(san('k7/8/1K6/8/8/8/8/7R w - -', 'h1', 'h8'), 'Rh8#');
  assert.equal(san('8/8/8/8/3Pp3/8/8/k3K3 b - d3', 'e4', 'd3'), 'exd3');
});
test('save and load', () => {
  const g = new Game(); run(g, 'e2e4 e7e5'); g.resign('w');
  const copy = Game.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));
  assert.equal(toFen(copy.position), toFen(g.position));
  assert.deepEqual(copy.status(), g.status());
});
test('promotion survives saving, bad promotion text throws', () => {
  const start = '8/P6k/8/8/8/8/8/K7 w - - 0 1';
  const g = new Game(start); g.play({ from: 'a7', to: 'a8', promotion: 'N' });
  assert.deepEqual(g.toJSON().moves, ['a7a8n']);
  assert.equal(toFen(Game.fromJSON(g.toJSON()).position), toFen(g.position));
  for (const move of ['a7a8', 'a7a8k', 'a7a8N'])
    assert.throws(() => Game.fromJSON({ ...g.toJSON(), moves: [move] }), Error, move);
  assert.throws(() => Game.fromJSON({ ...new Game().toJSON(), moves: ['e2e4q'] }), Error);
});
test('damaged saves throw', () => {
  const good = new Game().toJSON();
  for (const bad of [null, {}, 'text', { ...good, version: 2 }, { ...good, start: 'x' },
    { ...good, moves: ['e2e5'] }, { ...good, moves: 'e2e4' },
    { ...good, ending: { result: 'x', reason: 'y' } }])
    assert.throws(() => Game.fromJSON(bad), Error);
});
test('engine stays free of screen code', () => {
  for (const f of readdirSync('src/engine'))
    assert.doesNotMatch(readFileSync('src/engine/' + f, 'utf8'),
      /\b(document|window|localStorage)\b/, f);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement.** `README.md`: what Free Chess is, current stage, `npm test`, folder table, licence.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS, 0 failures.
- [ ] **Step 5: Commit** `feat(engine): move names, save and load, public API`
