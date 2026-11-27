# Free Chess, Stage 2: 2D Board and Friend Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## In simple words

After this stage you can **open the website on your computer and play a full game with a friend** on the same device, on a flat board.

| Task | What gets built |
|---|---|
| 1 | Undo reverses exactly the last action |
| 2 | The first theme: board colours and our own piece drawings |
| 3 | The flat board, with tapping and dragging |
| 4 | The game controls: moves, promotion, undo, flip, resign, draws |
| 5 | Text, move list, captured pieces, saving the game |
| 6 | Home page and game setup page |
| 7 | The game page, checked at phone and PC sizes |

**Not in this stage:** playing the computer (stage 3), lessons (stage 4), 3D view, extra themes and the premium home page (stage 5). Publishing happens only when you say yes.

**One choice to confirm:** after a resignation or a draw, the first **Undo** removes only that result; the next Undo takes back a move. If you claimed a draw together with a move, one Undo takes back both, because they were one action.

---

**Goal:** A playable two-player chess game in the browser, saved on the device.

**Architecture:** Pure logic (controller, board geometry, drag tracking, view text, storage, routing) is kept apart from the DOM and tested in Node. Thin DOM modules render it. Screens import the engine only through `src/engine/index.js`; the board knows nothing about screens; themes are data only.

**Tech Stack:** HTML, CSS, JavaScript ES modules, Node 24 test runner. No npm packages, no build step.

**Spec:** `docs/superpowers/specs/2026-11-27-chess-website-design.md` (paths are relative to `D:\Social_data\chess`).

## Global Constraints

- All our own code and drawings; no npm dependencies, no copied artwork.
- Each part in its own folder. `engine/` has no screen code; a theme folder holds only appearance.
- Screen text lives in `content/`, apart from the code. Words must be plain enough for a beginner.
- Premium dark and gold look, as in `design/home-preview.html`. Must work on a phone and a PC.
- Tapping a piece never forces a move. A promotion counts only after the piece is chosen; cancelling uses no turn.
- Saved only on the visitor's device. Nothing is sent anywhere.
- No buttons for features that do not exist yet (no Hint, no 2D/3D).
- Page text is inserted with `textContent`; theme SVG (our own files) is the only inserted markup.
- Work on branch `stage-2-board`. Commits stay local; no push.

## Review Focus

1. Fast double taps, or taps while a question box is open: no extra move and no second box. Task 4.
2. Damaged saved data, or a browser that blocks storage: the site still opens and plays. Task 5.
3. Reloading in the middle of a game: moves, flip and "turn the board" come back. Tasks 5 and 7.
4. Leaving the game page (browser Back) with a question box open: the box closes and nothing happens later. Task 7.
5. A drag released outside the board, interrupted, or joined by a second finger: no move, piece returns. Task 3.

## File Structure

| File | One job |
|---|---|
| `src/engine/game.js` (change) | Undo order |
| `themes/index.js` | Theme list, checking and fallback |
| `themes/boards/walnut/theme.js` | Board colours |
| `themes/styles/classic/theme.js` | Our piece drawings |
| `themes/colours/ivory-ebony/theme.js` | Piece colours |
| `src/board/2d/layout.js` | Square positions on screen |
| `src/board/2d/drag.js` | Telling taps from drags |
| `src/board/2d/board.js` | Drawing the flat board |
| `src/screens/play/controller.js` | What each tap and button does |
| `src/screens/play/view-model.js` | Move list, captured pieces, status text |
| `src/screens/play/setup.js` | Setup page |
| `src/screens/play/game-screen.js` | Game page |
| `src/screens/home/home.js` | Home page |
| `src/shared/storage.js` | Saving on the device |
| `src/shared/router.js` | Moving between pages |
| `src/shared/dialog.js` | Question boxes |
| `src/shared/dom.js` | Small element helper |
| `src/app.js` | Starts the site |
| `content/play.js`, `content/home.js` | All visible text |
| `styles/base.css`, `styles/home.css`, `styles/play.css`, `styles/board.css` | Appearance |
| `index.html` | The single page |
| `tools/serve.mjs` | Local test server |

---

### Task 1: Undo order

**Files:**
- Modify: `src/engine/game.js` (`undo`, `claimDraw`), `src/engine/save.js` (`readEnding`), spec section 4 button table
- Test: `tests/engine/undo.test.js`

**Interfaces:**
- Produces: `game.undo(): boolean`. If the ending was set by a claim made with a move, remove the ending and that move together. If a player set any other ending (resignation, agreed draw, claim of the current position), remove only the ending. Otherwise remove the last move. `false` if there is nothing to remove.
- A claim made with a move stores `withMove: true` in its ending; `toJSON` keeps it. `Game.fromJSON` accepts `withMove` only as `true`, only on a `threefold` or `fifty` ending, and only when a move exists. `status()` does not show it.

- [ ] **Step 1: Write the failing test**

```js
test('undo first reverses a resignation, then a move', () => {
  const g = new Game(); run(g, 'e2e4'); g.resign('b');
  assert.equal(g.undo(), true);
  assert.deepEqual([g.status().over, g.history().length], [false, 1]);
  g.undo();
  assert.equal(g.history().length, 0);
});
test('undo of an agreed draw keeps the moves', () => {
  const g = new Game(); run(g, 'e2e4'); g.agreeDraw(); g.undo();
  assert.deepEqual([g.status().over, g.history().length], [false, 1]);
});
test('undo of checkmate removes the mating move', () => {
  const g = new Game(); run(g, 'f2f3 e7e5 g2g4 d8h4'); g.undo();
  assert.deepEqual([g.status().over, g.history().length], [false, 3]);
});
const SEVEN = 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1';
const reload = g => Game.fromJSON(JSON.parse(JSON.stringify(g.toJSON())));
test('undo of a claim made with a move takes back both', () => {
  const g = new Game(); run(g, SEVEN); g.claimDraw({ from: 'f6', to: 'g8' });
  for (const game of [g, reload(g)]) {
    assert.equal(game.undo(), true);
    assert.deepEqual([game.status().over, game.history().length, game.position.turn], [false, 7, 'b']);
    assert.equal(game.claimOptions().moves.length, 1);
  }
});
test('undo of a claim made now keeps the moves', () => {
  const g = new Game(); run(g, SEVEN + ' f6g8'); g.claimDraw();
  for (const game of [g, reload(g)]) {
    game.undo();
    assert.deepEqual([game.history().length, game.claimOptions().now], [8, 'threefold']);
  }
});
test('a wrong claim-with-move mark is refused', () => {
  const empty = new Game().toJSON();
  const g = new Game(); run(g, SEVEN); g.claimDraw({ from: 'f6', to: 'g8' });
  for (const bad of [
    { ...empty, ending: { result: 'draw', reason: 'agreement', withMove: true } },
    { ...g.toJSON(), ending: { result: 'draw', reason: 'threefold', withMove: 'yes' } },
  ]) assert.throws(() => Game.fromJSON(bad), Error);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: the resignation, agreed draw, claim-now and wrong-mark tests FAIL.
- [ ] **Step 3: Implement.** In the spec's Undo row add: "After a resignation or a draw by agreement or claim, Undo first removes only that result. A claim made with a move is undone together with that move **(my call)**." The stage 1 tests stay unchanged.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(engine): undo a result before a move`

---

### Task 2: Themes

**Files:**
- Create: `themes/index.js`, `themes/boards/walnut/theme.js`, `themes/styles/classic/theme.js`, `themes/colours/ivory-ebony/theme.js`
- Test: `tests/themes/themes.test.js`

**Interfaces:**
- Produces:
  - `THEMES = { boards: ['walnut'], styles: ['classic'], colours: ['ivory-ebony'] }`, `DEFAULTS = { boards: 'walnut', styles: 'classic', colours: 'ivory-ebony' }`
  - `validateTheme(kind, theme): boolean`
  - `loadTheme(kind, id, importer = path => import(path)): Promise<Theme>`; an unknown id, failed import or invalid theme gives the default (imported statically).
  - Shapes (each file's default export): board `{ id, name, light, dark, frame }`; colour `{ id, name, white: { fill, line }, black: { fill, line } }`; style `{ id, name, pieces: { K, Q, R, B, N, P } }`. Colours are `#rrggbb`. Each piece is SVG inner markup for `viewBox="0 0 45 45"`. `validateTheme` allows only the tags `g path circle ellipse rect line polygon polyline` and the double-quoted attributes `d cx cy r rx ry x y x1 y1 x2 y2 width height points transform stroke-width stroke-linecap stroke-linejoin`, plus `fill` only with the exact value `none`; no text outside tags and no `url(`. The whole string must be well formed: shapes are self-closing, every `<g>` has its `</g>`, no attribute appears twice in a tag, and no value contains `&`, `<` or `>`.
- Values: walnut `#e6c797`, `#a8744a`, `#2a170c`; ivory-ebony white `#f7ecd4` line `#3a2a14`, black `#201c22` line `#d8c9a8`.

- [ ] **Step 1: Write the failing tests**

```js
const KINDS = ['boards', 'styles', 'colours'];
test('every theme folder is listed and complete', async () => {
  for (const kind of KINDS) {
    assert.deepEqual(readdirSync('themes/' + kind).sort(), [...THEMES[kind]].sort());
    for (const id of THEMES[kind]) {
      const theme = await loadTheme(kind, id);
      assert.equal(theme.id, id);
      assert.equal(validateTheme(kind, theme), true, id);
    }
  }
});
test('broken or unknown themes fall back to the default', async () => {
  const cases = [
    loadTheme('boards', 'nope'),
    loadTheme('boards', 'walnut', async () => { throw new SyntaxError('broken'); }),
    loadTheme('boards', 'walnut', async () => ({ default: { id: 'walnut', light: 'red' } })),
  ];
  for (const theme of await Promise.all(cases)) assert.equal(theme.id, 'walnut');
});
test('piece drawings are safe, colourless markup', async () => {
  const classic = await loadTheme('styles', 'classic');
  assert.equal(new Set(Object.values(classic.pieces)).size, 6);
  for (const bad of ['text', '<script>x</script>', '<use href="#a"/>', '<foreignObject/>',
    '<image href="http://x/y.png"/>', '<style>path{}</style>', '<path d="M0 0" style="fill:red"/>',
    '<path d="M0 0" fill="red"/>', '<path d="M0 0" stroke="red"/>',
    '<path d="M0 0" transform="url(#a)"/>', '<circle r="3" onload="x()"/>',
    '<path d="M0 0">', '<g><path d="M0 0"/>', '<path d="M0 0"/></g>', '<path d="&#x4d;0 0"/>',
    '<path d="M0 0" d="M1 1"/>', '<path d="M0 0" fill="None"/>', '<path d="M0 0"/><path'])
    assert.equal(validateTheme('styles', { ...classic, pieces: { ...classic.pieces, K: bad } }), false, bad);
  const grouped = '<g transform="translate(1 1)"><path d="M0 0" fill="none"/></g>';
  assert.equal(validateTheme('styles', { ...classic, pieces: { ...classic.pieces, K: grouped } }), true);
});
test('pieces stay visible on every board', async () => {
  // contrast(a, b) is the WCAG contrast formula, written in the test
  for (const colourId of THEMES.colours) {
    const colours = await loadTheme('colours', colourId);
    assert.ok(contrast(colours.white.fill, colours.black.fill) >= 4.5, colourId);
    for (const side of [colours.white, colours.black]) {
      assert.ok(contrast(side.fill, side.line) >= 3, colourId);
      for (const boardId of THEMES.boards) {
        const board = await loadTheme('boards', boardId);
        for (const square of [board.light, board.dark]) // outline or body must stand out
          assert.ok(Math.max(contrast(side.fill, square), contrast(side.line, square)) >= 3,
            colourId + ' on ' + boardId);
      }
    }
  }
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL, module not found.
- [ ] **Step 3: Implement.** Draw the six pieces ourselves with simple paths, circles and rects; each must be recognisable at 40 pixels.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(themes): theme list, fallback and first theme`

---

### Task 3: The flat board

**Files:**
- Create: `src/board/2d/layout.js`, `src/board/2d/drag.js`, `src/board/2d/board.js`, `src/shared/dom.js`, `styles/board.css`
- Test: `tests/board/layout.test.js`, `tests/board/drag.test.js`

**Interfaces:**
- Consumes: Task 2 theme shapes; engine squares (0..63).
- Produces:
  - `squareAt(x, y, size, orientation: 'w'|'b'): number | null`, `cellOf(square, orientation): { col, row }`
  - `createDragTracker({ threshold = 8, canDrag(square), onTap(square), onDragStart(from), onDragMove(x, y), onDrop(from, to | null) })` returning `{ down(p), move(p), up(p), cancel(p) }` with `p = { id, x, y, square }`
  - `el(tag, attributes?, ...children): HTMLElement` (string children become text nodes)
  - `createBoard(container, { onTap(square), onDragStart(from), onDrop(from, to | null), canDrag(square) })` returning `{ setPosition(board), setHighlights({ selected, targets: [{ square, capture }], lastMove: { from, to } | null, check }), setOrientation(color), setTheme({ board, style, colours }), destroy() }`. The 3D board of stage 5 will offer the same methods.
- Board rules: 64 `<button>` squares with `aria-label` such as `"e2, white pawn"`; file and rank letters along the edge; `touch-action: none`; pointer events go through the drag tracker; a `click` with `event.detail === 0` (keyboard) calls `onTap`; the dragged piece follows the pointer. On every drop or cancel the board first removes the floating piece and shows it on its starting square, then calls `onDrop`; only `setPosition` moves it (so it waits on its own square while the promotion box is open).

- [ ] **Step 1: Write the failing tests**

```js
test('screen points to squares', () => {
  assert.equal(squareAt(0, 0, 800, 'w'), 56);
  assert.equal(squareAt(799, 799, 800, 'w'), 7);
  assert.equal(squareAt(0, 0, 800, 'b'), 7);
  assert.equal(squareAt(799, 799, 800, 'b'), 56);
  for (const [x, y] of [[-1, 0], [0, -1], [800, 0], [0, 800]])
    assert.equal(squareAt(x, y, 800, 'w'), null);
  assert.deepEqual(cellOf(0, 'w'), { col: 0, row: 7 });
  assert.deepEqual(cellOf(0, 'b'), { col: 7, row: 0 });
});

const tracker = (draggable = true) => {
  const log = [];
  const t = createDragTracker({ canDrag: () => draggable,
    onTap: s => log.push(['tap', s]), onDragStart: s => log.push(['start', s]),
    onDragMove: () => {}, onDrop: (a, b) => log.push(['drop', a, b]) });
  return { t, log };
};
const at = (square, x, y = 0, id = 1) => ({ id, square, x, y });
test('small movement is a tap', () => {
  const { t, log } = tracker();
  t.down(at(12, 0)); t.move(at(12, 3)); t.up(at(12, 3));
  assert.deepEqual(log, [['tap', 12]]);
});
test('a drag starts once and drops', () => {
  const { t, log } = tracker();
  t.down(at(12, 0)); t.move(at(20, 20)); t.move(at(28, 40)); t.up(at(28, 40));
  assert.deepEqual(log, [['start', 12], ['drop', 12, 28]]);
});
test('outside the board or interrupted drops nowhere', () => {
  const a = tracker();
  a.t.down(at(12, 0)); a.t.move(at(null, 50)); a.t.up(at(null, 50));
  assert.deepEqual(a.log.at(-1), ['drop', 12, null]);
  const b = tracker();
  b.t.down(at(12, 0)); b.t.move(at(20, 50)); b.t.cancel(at(20, 50)); b.t.up(at(20, 50));
  assert.deepEqual(b.log.at(-1), ['drop', 12, null]);
  assert.equal(b.log.length, 2);
});
test('a second finger is ignored', () => {
  const { t, log } = tracker();
  t.down(at(12, 0, 0, 1)); t.down(at(52, 0, 0, 2)); t.up(at(52, 0, 0, 2));
  assert.deepEqual(log, []);
  t.up(at(12, 0, 0, 1));
  assert.deepEqual(log, [['tap', 12]]);
});
test('dragging something that cannot move does nothing', () => {
  const { t, log } = tracker(false);
  t.down(at(30, 0)); t.move(at(38, 40)); t.up(at(38, 40));
  assert.deepEqual(log, []);
});
test('presses off the board are ignored', () => {
  const { t, log } = tracker();
  t.down(at(null, 0)); t.up(at(null, 0));
  assert.deepEqual(log, []);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement** the five files. The board is checked in the browser in Task 7.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(board): flat board with tap and drag`

---

### Task 4: Game controller

**Files:**
- Create: `src/screens/play/controller.js`
- Test: `tests/play/controller.test.js`

**Interfaces:**
- Consumes: `Game`, `squareName` from `src/engine/index.js`; Task 1 undo.
- Produces: `createPlayController({ game, autoFlip = false, flipped = false, onChange = () => {} })` returning
  - `view()`: `{ board, turn, orientation, selected, targets: [{ square, capture }], lastMove, check, status, pending, claim: 'none' | 'available' | 'choosing', canUndo, autoFlip, flipped }`
  - `tap(square)`, `select(square)`, `canDrag(square): boolean`, `drop(from, to | null)`, `undo()`, `flip()`, `resign()`, `offerDraw()`, `claim()`, `answer(value)`, `game`, `destroy()`
- `select` picks up a movable piece without ever unselecting it (used when a drag starts). `canDrag` is true only for a piece that may be selected now. `answer` always clears the selection and leaves claim choosing. `onChange` is not called on creation.
- `pending` is `null` or `{ type: 'promotion', color }`, `{ type: 'resign', color }`, `{ type: 'draw-offer', by }`, `{ type: 'claim', move: { from, to } | null }`. While it is set, only `answer` acts. `answer` takes `'Q'|'R'|'B'|'N'|null` for promotion, otherwise `true`/`false`.
- Claim: `claim()` asks at once if a claim is correct now; otherwise it enters `choosing`, where `targets` first marks the pieces that have a claiming move, then that piece's claiming squares. `claim()` again leaves `choosing`.
- Orientation: base is the side to move if `autoFlip`, else White; `flipped` reverses it. With `autoFlip`, a flip is only a peek: the next move or undo sets `flipped` back to `false`. Without `autoFlip`, `flipped` stays until pressed again.
- `onChange` is called after every change; after `destroy()` every method does nothing.

- [ ] **Step 1: Write the failing tests**

```js
const make = (fen, extra) => createPlayController({ game: new Game(fen), ...extra });
const sq = squareIndex;
const taps = (c, moves) => moves.split(' ').forEach(m => {
  c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2))); });
const targets = c => c.view().targets.map(t => squareName(t.square)).sort();

test('tap a piece, then a target', () => {
  const c = make();
  c.tap(sq('e2'));
  assert.deepEqual(targets(c), ['e3', 'e4']);
  c.tap(sq('e4'));
  assert.equal(c.game.history().length, 1);
  assert.equal(c.view().selected, null);
  assert.deepEqual(c.view().lastMove, { from: sq('e2'), to: sq('e4') });
});
test('tapping never forces a move', () => {
  const c = make();
  c.tap(sq('e7')); assert.equal(c.view().selected, null);
  c.tap(sq('e2')); c.tap(sq('e2')); assert.equal(c.view().selected, null);
  c.tap(sq('e2')); c.tap(sq('g1')); assert.equal(c.view().selected, sq('g1'));
  c.tap(sq('e5')); assert.equal(c.view().selected, null);
  assert.equal(c.game.history().length, 0);
});
test('drag and drop', () => {
  const c = make();
  assert.deepEqual([c.canDrag(sq('e2')), c.canDrag(sq('e7')), c.canDrag(sq('e4'))], [true, false, false]);
  c.select(sq('e2')); c.select(sq('e2')); assert.equal(c.view().selected, sq('e2'));
  c.drop(sq('e2'), null); c.drop(sq('e2'), sq('e5'));
  assert.equal(c.game.history().length, 0);
  c.drop(sq('e2'), sq('e4'));
  assert.equal(c.game.history().length, 1);
});
test('promotion waits for a choice; cancelling keeps the turn', () => {
  const c = make('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  taps(c, 'a7a8');
  assert.deepEqual(c.view().pending, { type: 'promotion', color: 'w' });
  c.tap(sq('a1')); c.undo(); c.resign();
  assert.equal(c.view().pending.type, 'promotion');
  c.answer(null);
  assert.deepEqual([c.view().pending, c.view().turn, c.game.history().length], [null, 'w', 0]);
  taps(c, 'a7a8'); c.answer('N'); c.answer('Q');
  assert.equal(c.view().board[sq('a8')], 'N');
  assert.equal(c.game.history().length, 1);
});
test('resigning asks first, and undo reverses it', () => {
  const c = make(); taps(c, 'e2e4');
  c.resign(); assert.deepEqual(c.view().pending, { type: 'resign', color: 'b' });
  c.answer(false); assert.equal(c.view().status.over, false);
  c.resign(); c.answer(true);
  assert.deepEqual([c.view().status.result, c.view().status.reason], ['w', 'resignation']);
  c.tap(sq('e7')); assert.equal(c.view().selected, null);
  assert.equal(c.view().canUndo, true);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length], [false, 1]);
});
test('draw offer', () => {
  const c = make();
  c.offerDraw(); assert.deepEqual(c.view().pending, { type: 'draw-offer', by: 'w' });
  c.offerDraw(); c.answer(false);
  assert.deepEqual([c.view().pending, c.view().status.over], [null, false]);
  c.offerDraw(); c.answer(true);
  assert.equal(c.view().status.reason, 'agreement');
});
test('claim with the next move', () => {
  const c = make(); taps(c, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(c.view().claim, 'available');
  c.claim();
  assert.equal(c.view().claim, 'choosing');
  assert.deepEqual(targets(c), ['f6']);
  c.tap(sq('e7')); assert.equal(c.game.history().length, 7);
  c.tap(sq('f6')); assert.deepEqual(targets(c), ['g8']);
  c.tap(sq('g8'));
  assert.deepEqual(c.view().pending, { type: 'claim', move: { from: sq('f6'), to: sq('g8') } });
  c.answer(false);
  assert.deepEqual([c.view().claim, c.game.history().length], ['available', 7]);
  c.claim(); c.drop(sq('f6'), sq('g8')); c.answer(true);
  assert.equal(c.view().status.reason, 'threefold');
});
test('claim now, and nothing to claim', () => {
  const c = make(); c.claim();
  assert.deepEqual([c.view().claim, c.view().pending], ['none', null]);
  taps(c, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  c.claim(); assert.deepEqual(c.view().pending, { type: 'claim', move: null });
  c.answer(true); assert.equal(c.view().status.reason, 'threefold');
});
test('board orientation', () => {
  const fixed = make(); assert.equal(fixed.view().orientation, 'w');
  fixed.flip(); assert.equal(fixed.view().orientation, 'b');
  taps(fixed, 'e2e4'); assert.equal(fixed.view().orientation, 'b');
  const turning = make(undefined, { autoFlip: true });
  taps(turning, 'e2e4'); assert.equal(turning.view().orientation, 'b');
  turning.flip(); assert.equal(turning.view().orientation, 'w');
  taps(turning, 'e7e5');
  assert.deepEqual([turning.view().orientation, turning.view().flipped], ['w', false]);
  turning.flip(); turning.undo();
  assert.deepEqual([turning.view().orientation, turning.view().flipped], ['b', false]);
});
test('check is marked, changes are reported, destroy stops everything', () => {
  let changes = 0;
  const c = make('4k3/8/8/8/8/8/8/r3K3 w - - 0 1', { onChange: () => changes++ });
  assert.equal(c.view().check, sq('e1'));
  c.tap(sq('e1')); assert.equal(changes, 1);
  c.destroy(); c.tap(sq('e2')); c.resign();
  assert.deepEqual([changes, c.game.history().length], [1, 0]);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement** the controller; no DOM access.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(play): game controller`

---

### Task 5: Text, move list and saving

**Files:**
- Create: `content/play.js`, `src/screens/play/view-model.js`, `src/shared/storage.js`
- Test: `tests/play/view-model.test.js`, `tests/shared/storage.test.js`

**Interfaces:**
- Consumes: `Game`, `parseFen`, `applyMove`, `toSan` from `src/engine/index.js`.
- Produces:
  - `capturedPieces(history): { w: string[], b: string[] }`: pieces each side has taken, ordered Q, R, B, N, P.
  - `moveRows(startFen, history): [{ number, white, black }]`; `black` is `''` if not yet played; a game starting with Black has `white: '…'`.
  - `statusText(status, turn): string`, using only strings from `content/play.js`.
  - `createStore(backend)` (a `localStorage`-like object or `null`) returning `saveGame({ game, autoFlip, flipped }): boolean` (a finished game or one with no moves clears the save and returns `false`), `loadGame(): { game, autoFlip, flipped } | null` (damaged data is removed), `clearGame()`, `loadSettings(): { autoFlip }`, `saveSettings({ autoFlip })`. Keys `freechess.game`, `freechess.settings`. No method ever throws.
- Exact status text: `White to move`, `Black to move`, with ` (check)` appended; `White wins by checkmate.`, `Black wins by checkmate.`, `White wins by resignation.`, `Black wins by resignation.`, `Draw by stalemate.`, `Draw: checkmate is impossible.`, `Draw: same position five times.`, `Draw: 75 moves each without a capture or pawn move.`, `Draw: same position three times.`, `Draw: 50 moves each without a capture or pawn move.`, `Draw agreed.`, and for a drawn resignation `Draw: the other side cannot checkmate.`

- [ ] **Step 1: Write the failing tests**

```js
test('captured pieces and move list', () => {
  const g = new Game(); run(g, 'e2e4 d7d5 e4d5 d8d5');
  assert.deepEqual(capturedPieces(g.history()), { w: ['p'], b: ['P'] });
  assert.deepEqual(moveRows(START_FEN, g.history()),
    [{ number: 1, white: 'e4', black: 'd5' }, { number: 2, white: 'exd5', black: 'Qxd5' }]);
});
test('a game that starts with Black', () => {
  const fen = '4k3/8/8/8/8/8/8/4K2R b - - 0 5';
  const g = new Game(fen); run(g, 'e8d7');
  assert.deepEqual(moveRows(fen, g.history()), [{ number: 5, white: '…', black: 'Kd7' }]);
});
test('status text', () => {
  const s = (over, result, reason, check = false) => ({ over, result, reason, check });
  assert.equal(statusText(s(false, null, null), 'w'), 'White to move');
  assert.equal(statusText(s(false, null, null, true), 'b'), 'Black to move (check)');
  assert.equal(statusText(s(true, 'b', 'checkmate'), 'w'), 'Black wins by checkmate.');
  assert.equal(statusText(s(true, 'w', 'resignation'), 'b'), 'White wins by resignation.');
  assert.equal(statusText(s(true, 'draw', 'resignation'), 'b'), 'Draw: the other side cannot checkmate.');
  for (const reason of ['stalemate', 'dead-position', 'fivefold', 'seventyfive', 'threefold', 'fifty', 'agreement'])
    assert.match(statusText(s(true, 'draw', reason), 'w'), /^Draw/);
});

const fake = () => { const data = new Map(); return { data,
  getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)),
  removeItem: k => data.delete(k) }; };
test('a game is saved and restored', () => {
  const store = createStore(fake());
  const game = new Game(); run(game, 'e2e4');
  assert.equal(store.saveGame({ game, autoFlip: true, flipped: true }), true);
  const saved = store.loadGame();
  assert.deepEqual([saved.autoFlip, saved.flipped, saved.game.history().length], [true, true, 1]);
});
test('finished or empty games are not kept', () => {
  const backend = fake(); const store = createStore(backend);
  const game = new Game(); run(game, 'e2e4');
  store.saveGame({ game }); game.resign('b');
  assert.equal(store.saveGame({ game }), false);
  assert.equal(store.loadGame(), null);
  assert.equal(store.saveGame({ game: new Game() }), false);
});
test('damaged data is removed', () => {
  for (const text of ['{', 'null', '[]', '{"game":{"version":9}}']) {
    const backend = fake(); backend.data.set('freechess.game', text);
    assert.equal(createStore(backend).loadGame(), null, text);
    assert.equal(backend.data.has('freechess.game'), false, text);
  }
});
test('blocked or missing storage never breaks the site', () => {
  const blocked = () => { throw new Error('blocked'); };
  for (const backend of [null, { getItem: blocked, setItem: blocked, removeItem: blocked }]) {
    const store = createStore(backend);
    const game = new Game(); run(game, 'e2e4');
    assert.equal(store.saveGame({ game }), false);
    assert.equal(store.loadGame(), null);
    store.clearGame(); store.saveSettings({ autoFlip: true });
    assert.deepEqual(store.loadSettings(), { autoFlip: false });
  }
});
test('settings', () => {
  const store = createStore(fake());
  store.saveSettings({ autoFlip: true });
  assert.deepEqual(store.loadSettings(), { autoFlip: true });
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement** the three files. `content/play.js` holds every visible word of the play pages.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(play): move list, status text and saving`

---

### Task 6: Home page, setup page and local server

**Files:**
- Create: `index.html`, `src/app.js`, `src/shared/router.js`, `src/shared/dialog.js`, `src/screens/home/home.js`, `src/screens/play/setup.js`, `content/home.js`, `styles/base.css`, `styles/home.css`, `tools/serve.mjs`
- Modify: `package.json` (add `"start": "node tools/serve.mjs"`), `content/play.js`, `D:\Social_data\.claude\launch.json` (add `chess`: `node D:\Social_data\chess\tools\serve.mjs`, port 8024)
- Test: `tests/shared/router.test.js`, `tests/tools/serve.test.js`

**Interfaces:**
- Consumes: `el` (Task 3), `createStore` (Task 5).
- Produces:
  - `routeName(hash): 'home' | 'play' | 'game'` (anything else is `'home'`); `createRouter(root, screens, context)` where each screen is `(root, context) => cleanup`; the old cleanup runs before the next screen.
  - `context = { store, go(name), session: null | { game, autoFlip, flipped } }`
  - `showDialog({ title, message, buttons: [{ label, value, primary }], dismissValue, dismissOnOutside = false }) => { result: Promise, close() }`, using a modal `<dialog>`; the promise resolves once; after `close()` it never resolves.
  - Escape: handle `cancel` with `preventDefault()` and resolve `dismissValue`. A browser may close the box without a cancellable `cancel`, so a `close` event not caused by us also resolves `dismissValue`.
  - Outside tap (only when `dismissOnOutside`): resolve `dismissValue` when the pointer is both pressed and released on the `<dialog>` element itself. The dialog has no padding (an inner box holds it), and the press must start after the box opened, so the tap that made the move cannot close it.
  - `resolvePath(root, url): string | null` in `tools/serve.mjs` (drop the query, decode once, split on `/` and `\`; null for badly encoded text, any part starting with a dot or containing `:`, and anything outside the root; do not normalise `..` away). The server listens on `127.0.0.1:8024` (or `PORT`), serves `.html .js .css .svg .json` with correct types.
- Home: name **Free Chess**, a line saying free with no login, a **Play** card, and Learn the moves, Rules, Rankings, Themes cards marked `Coming soon` (not buttons).
- Setup: **Friend, same device** (selected); **Computer** shown as `Coming soon`; checkbox `Turn the board after each move` (remembered); **Start game**; **Continue game** when a save exists. Starting while a save exists asks `Start a new game? The unfinished game will be lost.`

- [ ] **Step 1: Write the failing tests**

```js
test('route names', () => {
  assert.equal(routeName('#/play'), 'play');
  assert.equal(routeName('#/game'), 'game');
  for (const h of ['', '#', '#/', '#/nope', '#/game/x', '#/__proto__']) assert.equal(routeName(h), 'home', h);
});
test('the server stays inside the project', () => {
  const root = path.resolve('.');
  assert.equal(resolvePath(root, '/'), path.join(root, 'index.html'));
  assert.equal(resolvePath(root, '/src/app.js?x=1'), path.join(root, 'src', 'app.js'));
  for (const url of ['/../secret', '/..%2f..%2fsecret', '/%2e%2e/%2e%2e/x', '/src/..%5c..%5cx',
    '/%E0%A4%A', '/.git/config', '/src/.hidden', '/C:/Windows/win.ini'])
    assert.equal(resolvePath(root, url), null, url);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL.
- [ ] **Step 3: Implement** the files. Importing `tools/serve.mjs` must not start the server.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Check in the browser** (preview `chess`): home shows five cards; Play opens setup; no console errors; at width 375 there is no sideways scrolling.
- [ ] **Step 6: Commit** `feat: home page, setup page and local server`

---

### Task 7: Game page

**Files:**
- Create: `src/screens/play/game-screen.js`, `styles/play.css`
- Modify: `src/app.js`, `content/play.js`, `README.md`
- Test: `tests/architecture.test.js`

**Interfaces:**
- Consumes: every earlier task.
- Produces: `gameScreen(root, context): cleanup`. With no session it continues the saved game, else goes to `play`.
- Layout: phone: status, the other side's captured pieces, full-width board, own captured pieces, buttons, move list. From 900px: board left, panel right.
- Buttons: Undo, Flip, Claim draw (only when `claim` is not `'none'`; reads `Cancel claim` while choosing), Offer draw, Resign, New game, Home.
- Questions (only the promotion box closes on an outside tap; the others need a button or Escape, which always means "no"): promotion (four pieces drawn with the theme, plus Cancel; Escape cancels), resign, draw offer (`Black, White offers a draw.` Accept / Refuse), claim, new game (only if a game is in progress).
- End box: status text with **Play again**, **Home**, **See board**; shown once each time the game ends. **Play again** starts a new game with the same board-turning choice.
- The game is saved after every change. Cleanup destroys the controller and board and closes any open box.

- [ ] **Step 1: Write the failing test**

```js
const files = dir => readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.js'))
  .map(f => [path.join(dir, f), readFileSync(path.join(dir, f), 'utf8')]);
const imports = text => [...text.matchAll(/from\s+'([^']+)'/g)].map(m => m[1]);
test('parts stay separate', () => {
  for (const [file, text] of files('src/screens'))
    for (const from of imports(text))
      if (from.includes('engine/')) assert.match(from, /engine\/index\.js$/, file);
  for (const [file, text] of files('src/board'))
    for (const from of imports(text)) assert.doesNotMatch(from, /screens|content/, file);
  for (const [file, text] of files('themes'))
    for (const from of imports(text)) assert.doesNotMatch(from, /src\//, file);
  for (const file of ['src/screens/play/controller.js', 'src/screens/play/view-model.js',
    'src/board/2d/layout.js', 'src/board/2d/drag.js'])
    assert.doesNotMatch(readFileSync(file, 'utf8'), /\b(document|window|localStorage)\b/, file);
});
test('the game page exists', () => {
  assert.ok(existsSync('src/screens/play/game-screen.js'));
});
```

- [ ] **Step 2: Run `npm test`.** Expected: `the game page exists` FAILS.
- [ ] **Step 3: Implement** the game page; update the README (stage 2 built, `npm start`).
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Check in the browser** at 1366x768 and 375x812, with no console errors:
  1. Play `f2f3 e7e5 g2g4 d8h4` by tapping: end box says `Black wins by checkmate.`
  2. See board, Undo: three moves remain and play continues.
  3. Drag a piece to a legal square (moves) and off the board (returns).
  4. Reload: Continue game restores moves, flip and board turning.
  5. Open Resign, press browser Back: the box is gone, no result was recorded.
  6. Phone width: board fills the width, no sideways scrolling, buttons at least 44px tall.
  7. Set `localStorage['freechess.game'] = '{'`, reload: the site opens, no Continue button.
  8. Promotion (save a game one step from promoting, then continue it): tapping and dragging both open the box and it stays open; while it is open the pawn sits on its starting square with no floating piece; an outside tap leaves it there.
  9. Resign box: an outside tap does nothing; pressing Escape twice records no result.
  10. Screenshot both sizes for the owner.
- [ ] **Step 6: Commit** `feat(play): game page`
