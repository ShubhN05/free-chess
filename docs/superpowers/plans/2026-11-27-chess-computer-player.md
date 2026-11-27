# Free Chess, Stage 3: Computer Player Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## In simple words

After this stage you can **play against the computer**.

| Level | How it plays |
|---|---|
| **Easy** | Looks very little ahead and often makes mistakes, so a beginner can win |
| **Medium** | Looks a few moves ahead, takes free pieces, finds a mate in one |
| **Hard** | Thinks for about two seconds each move |

You choose the level and your colour (White, Black or Random). There is also a **Hint** button, and **Undo** takes back your move together with the computer's reply. Hard suits casual players; it is not an expert.

| Task | What gets built |
|---|---|
| 1 | How the computer judges a position and looks ahead |
| 2 | The three levels, and when it claims a draw |
| 3 | Thinking in the background, so the screen never freezes |
| 4 | Game controls against the computer |
| 5 | Setup choices and saving |
| 6 | The game page, checked in the browser |
| 7 | Put it online as stage 3 (only after you say yes) |

---

**Goal:** A computer opponent with three levels on the live site.

**Architecture:** `src/bot/` searches using only the engine's moves. It runs in a Web Worker behind a small client, with a same-page fallback. The play controller asks the client for moves; screens only draw.

**Tech Stack:** JavaScript ES modules, module Web Worker, Node 24 test runner. No npm packages.

**Spec:** `docs/superpowers/specs/2026-11-27-chess-website-design.md` (paths are relative to `D:\Social_data\chess`).

## Global Constraints

- All our own code; no Stockfish, no npm dependencies.
- `bot/` imports the engine only through `src/engine/index.js` and never has its own copy of the rules.
- The computer never makes an illegal move, and the screen keeps working while it thinks.
- Levels are exactly Easy, Medium, Hard; Hard searches for about 2 seconds.
- Medium and Hard count a repeated position, and the 50-move and 75-move limits, as a draw while thinking.
- At any level the computer claims a draw if it judges itself ahead by no more than 150 centipawns (1.5 pawns), level, or behind. The number is one setting.
- Friend games behave exactly as in stage 2. All visible text is in `content/`.
- Work on branch `stage-3-computer`. No push until the owner says yes.

## Review Focus

1. Undo, New game, Home or Back while the computer thinks: the late answer changes nothing and the thinking stops. Tasks 3 and 4.
2. A browser without module workers, or a worker that crashes: the computer still moves. Task 3.
3. Reload during the computer's turn: it thinks again and moves. Tasks 4 and 5.
4. Taps or drags during the computer's turn, and Hint pressed twice: ignored. Task 4.
5. A slow phone runs out of time at once: a legal move is still returned. Task 1.

## File Structure

| File | One job |
|---|---|
| `src/bot/evaluate.js` | Score a position |
| `src/bot/search.js` | Look ahead |
| `src/bot/levels.js` | Settings of each level |
| `src/bot/choose.js` | Move or draw claim for a game |
| `src/bot/worker.js` | Background thread entry |
| `src/bot/client.js` | Ask for a move, cancel, fall back |
| `src/screens/play/controller.js` (change) | Computer turns, undo, hint |
| `src/screens/play/setup-model.js` | Colour choice |
| `src/screens/play/setup.js`, `game-screen.js` (change) | Pages |
| `src/shared/storage.js` (change) | Save opponent and choices |
| `content/play.js`, `content/home.js` (change) | Text |

---

### Task 1: Judging and looking ahead

**Files:**
- Create: `src/bot/evaluate.js`, `src/bot/search.js`
- Test: `tests/bot/search.test.js`

**Interfaces:**
- Consumes: `legalMoves`, `applyMove`, `inCheck`, `isDeadPosition`, `positionKey`.
- Produces:
  - `evaluate(position): number`, centipawns for the side to move. Material P100 N320 B330 R500 Q900, plus our own piece-square values that are mirrored for Black.
  - `MATE = 100000`; `search(position, { depth, quiet, drawAware, timeMs, seen = new Set(), now = () => performance.now(), random = Math.random }): { move, score, depth } | null` (`null` only if there is no legal move).
- Search rules: negamax with alpha-beta and iterative deepening up to `depth`. Order moves: previous best first, then captures (largest victim, smallest attacker), then the rest; shuffle with `random` first so equal moves vary. A mated side scores `-MATE + ply`, so faster mates win; stop deepening once a mate is found. With `quiet`, leaf positions go on through captures and queen promotions (all moves when in check). "Stand pat" (stopping on the current score) is allowed only when not in check. This extra look is at most 10 half-moves deep; at the limit a mated position still scores as mate, any other gets `evaluate`. With `drawAware`, a child scores 0 if `halfmove >= 4` and its key is in `seen` or on the current line, or if `halfmove >= 100` and it is not mate. Stalemate and dead positions score 0. When `timeMs` runs out, return the last completed depth; depth 1 is always completed.

- [ ] **Step 1: Write the failing tests**

```js
const best = (fen, extra) => {
  const r = search(parseFen(fen), { depth: 3, quiet: true, drawAware: true, timeMs: 5000, random: () => 0.5, ...extra });
  return squareName(r.move.from) + squareName(r.move.to);
};
test('evaluation is balanced and mirrored', () => {
  assert.equal(evaluate(parseFen(START_FEN)), 0);
  assert.equal(evaluate(parseFen('4k3/8/8/8/8/8/3P4/4K3 w - -')),
    evaluate(parseFen('4k3/3p4/8/8/8/8/8/4K3 b - -')));
  assert.ok(evaluate(parseFen('4k3/8/8/8/8/8/8/Q3K3 w - -')) > 800);
  assert.ok(evaluate(parseFen('4k3/8/8/8/8/8/8/Q3K3 b - -')) < -800);
});
test('finds a mate in one', () => {
  assert.equal(best('k7/8/1K6/8/8/8/8/7R w - -'), 'h1h8');
  assert.equal(best('6k1/5ppp/8/8/8/8/8/R5K1 w - -'), 'a1a8');
  assert.equal(best('r5k1/8/8/8/8/8/5PPP/6K1 b - -'), 'a8a1');
});
test('takes a free queen and leaves a defended pawn', () => {
  assert.equal(best('4k3/8/8/3q4/8/8/8/3RK3 w - -'), 'd1d5');
  assert.notEqual(best('4k3/8/2p5/3p4/8/8/8/3QK3 w - -', { depth: 1 }), 'd1d5');
});
test('a legal move even when time runs out at once', () => {
  let time = 0;
  const r = search(parseFen(START_FEN), { depth: 64, quiet: true, drawAware: true, timeMs: 1, now: () => (time += 1000) });
  assert.equal(r.depth, 1);
  assert.ok(legalMoves(parseFen(START_FEN)).some(m => m.from === r.move.from && m.to === r.move.to));
});
test('no move when the game is over', () => {
  assert.equal(search(parseFen('7k/5Q2/6K1/8/8/8/8/8 b - -'), { depth: 2, timeMs: 100 }), null);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, modules not found.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(bot): evaluation and search`

---

### Task 2: Levels and draw claims

**Files:**
- Create: `src/bot/levels.js`, `src/bot/choose.js`
- Test: `tests/bot/choose.test.js`

**Interfaces:**
- Consumes: `search`, `Game`.
- Produces:
  - `LEVELS`: `easy { depth: 1, quiet: false, drawAware: false, mistakes: 0.4, timeMs: 1000 }`, `medium { depth: 3, quiet: true, drawAware: true, mistakes: 0, timeMs: 3000 }`, `hard { depth: 64, quiet: true, drawAware: true, mistakes: 0, timeMs: 2000 }`, `hint` as hard with `timeMs: 1000`; `CLAIM_LIMIT = 150`.
  - `chooseMove(game, level, { random = Math.random, now, overrides = {} } = {}): Answer | null`, where `Answer` is `{ type: 'move', move: { from, to, promotion? } }` or `{ type: 'claim', move: null | { from, to } }` (square names). `null` if the game is over. It never changes `game`.
- Rules: `seen` holds the keys of every position in the game (replayed from `game.toJSON().start`). First, if a claim is possible and the search score is at most `CLAIM_LIMIT`, answer with the claim (now if possible, else with the first claiming move); `hint` never claims. Otherwise, with probability `mistakes` play a random legal move, else the search's move.

- [ ] **Step 1: Write the failing tests** (`seeded(n)` is a small seeded random helper in the test)

```js
const QUEEN = '7k/8/8/8/8/8/Q7/K7 w - - 0 1';
const LOOP = 'a2b2 h8g8 b2a2 g8h8';
const SEVEN = 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1';
const fast = { random: seeded(1), overrides: { timeMs: 500 } };
test('medium and hard find mate in one', () => {
  for (const level of ['medium', 'hard'])
    assert.deepEqual(chooseMove(new Game('k7/8/1K6/8/8/8/8/7R w - - 0 1'), level, fast).move,
      { from: 'h1', to: 'h8' });
});
test('does not repeat or claim when far ahead', () => {
  for (const moves of [LOOP, LOOP + ' ' + LOOP]) {
    const g = new Game(QUEEN); run(g, moves);
    const answer = chooseMove(g, 'medium', fast);
    assert.equal(answer.type, 'move');
    assert.ok(g.play(answer.move));
    assert.equal(g.repetitions(), 1);
  }
});
test('claims a level draw, now or with a move', () => {
  const g = new Game(); run(g, SEVEN);
  assert.deepEqual(chooseMove(g, 'medium', fast), { type: 'claim', move: { from: 'f6', to: 'g8' } });
  run(g, 'f6g8');
  for (const level of ['easy', 'medium', 'hard'])
    assert.deepEqual(chooseMove(g, level, { random: () => 0.9, overrides: { timeMs: 300 } }), { type: 'claim', move: null });
  assert.equal(chooseMove(g, 'hint', fast).type, 'move');
});
test('the game is left unchanged, and a finished game gets no answer', () => {
  const g = new Game(); chooseMove(g, 'easy', fast);
  assert.equal(g.history().length, 0);
  g.resign('w');
  assert.equal(chooseMove(g, 'hard', fast), null);
});
test('promotion answers keep the chosen piece', () => {
  const seen = new Set();
  for (let n = 0; n < 60; n++) {
    const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    const answer = chooseMove(g, 'easy', { random: seeded(n) });
    assert.ok(g.play(answer.move), JSON.stringify(answer.move));
    if (answer.move.promotion) seen.add(answer.move.promotion);
  }
  assert.ok(seen.size > 1, 'random mistakes include other promotion pieces');
});
test('many games with no illegal move', () => {
  const levels = ['easy', 'medium', 'hard'];
  for (let n = 0; n < 6; n++) {
    const g = new Game(); const random = seeded(n);
    for (let ply = 0; ply < 800 && !g.status().over; ply++) {
      const answer = chooseMove(g, levels[(n + ply) % 3], { random, overrides: { depth: 1, timeMs: 30 } });
      const done = answer.type === 'move' ? g.play(answer.move) : g.claimDraw(answer.move ?? undefined);
      assert.ok(done, `game ${n} ply ${ply}`);
    }
    assert.equal(g.status().over, true, `game ${n} finishes`);
  }
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(bot): levels and draw claims`

---

### Task 3: Thinking in the background

**Files:**
- Create: `src/bot/worker.js`, `src/bot/client.js`
- Test: `tests/bot/client.test.js`

**Interfaces:**
- Consumes: `chooseMove`, `Game.fromJSON`.
- Produces: `createBotClient({ createWorker, fallback, pause, minDelay = 500 } = {})` returning `{ think(save, level): Promise<Answer>, cancel(), destroy() }`.
  - Defaults: `createWorker` makes `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`; `fallback(save, level)` runs `chooseMove` on the page after a zero-delay timeout.
  - Worker messages: send `{ id, save, level }`; receive `{ id, answer }` or `{ id, error }`.
  - Only the newest request resolves; after `cancel()` or `destroy()` it never settles. `cancel()` during thinking terminates the worker; the next `think` makes a new one.
  - If the worker cannot be made, fires `onerror`, or replies with an error, use `fallback` for that request and all later ones. Reject only if `fallback` throws.
  - Except for `hint`, resolve no sooner than `minDelay` ms, using `pause(ms)`.

- [ ] **Step 1: Write the failing tests**

```js
const fakeWorker = () => { const made = []; return { made, create: () => {
  const w = { sent: [], ended: false, postMessage: m => w.sent.push(m), terminate: () => { w.ended = true; } };
  made.push(w); return w; } }; };
const tick = () => new Promise(resolve => setImmediate(resolve));
const state = promise => { const box = { done: false }; promise.then(v => Object.assign(box, { done: true, value: v }), e => Object.assign(box, { done: true, error: e })); return box; };
const client = (w, extra) => createBotClient({ createWorker: w.create, minDelay: 0, fallback: async () => 'fallback', ...extra });

test('asks the worker and ignores stale replies', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({ n: 1 }, 'easy'));
  const [sent] = w.made[0].sent;
  assert.deepEqual([sent.save, sent.level], [{ n: 1 }, 'easy']);
  w.made[0].onmessage({ data: { id: sent.id - 1, answer: 'old' } }); await tick();
  assert.equal(box.done, false);
  w.made[0].onmessage({ data: { id: sent.id, answer: 'new' } }); await tick();
  assert.equal(box.value, 'new');
});
test('cancel stops the worker and silences the request', async () => {
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'hard')); const first = w.made[0];
  c.cancel();
  assert.equal(first.ended, true);
  first.onmessage?.({ data: { id: first.sent[0].id, answer: 'late' } }); await tick();
  assert.equal(box.done, false);
  c.think({}, 'hard'); assert.equal(w.made.length, 2);
});
test('falls back when workers fail', async () => {
  const none = createBotClient({ createWorker: () => { throw new Error('no workers'); }, minDelay: 0, fallback: async () => 'fallback' });
  assert.equal(await none.think({}, 'easy'), 'fallback');
  const w = fakeWorker(); const c = client(w);
  const box = state(c.think({}, 'easy'));
  w.made[0].onerror({ preventDefault() {} }); await tick();
  assert.equal(box.value, 'fallback');
  assert.equal(await c.think({}, 'easy'), 'fallback');
  assert.equal(w.made.length, 1);
});
test('a failing fallback rejects', async () => {
  const c = createBotClient({ createWorker: () => { throw new Error(); }, minDelay: 0, fallback: async () => { throw new Error('boom'); } });
  await assert.rejects(c.think({}, 'easy'), /boom/);
});
test('moves are not instant, hints are', async () => {
  const waits = [];
  const c = createBotClient({ createWorker: () => { throw new Error(); }, fallback: async () => 'a', minDelay: 500, pause: async ms => { waits.push(ms); } });
  await c.think({}, 'easy'); await c.think({}, 'hint');
  assert.equal(waits.length, 1);
  assert.ok(waits[0] > 0 && waits[0] <= 500);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(bot): background thinking`

---

### Task 4: Game controls against the computer

**Files:**
- Modify: `src/screens/play/controller.js`
- Test: `tests/play/computer.test.js`

**Interfaces:**
- Consumes: a bot with `think(save, level)` and `cancel()`.
- Produces: `createPlayController` also takes `mode = { type: 'friend' }` or `{ type: 'computer', level, human: 'w' | 'b' }`, and `bot`. `view()` adds `mode`, `thinking`, `hint: { from, to } | null`, `hinting`, `botFailed`. New methods `hint()`, `retry()`.
- Computer mode: whenever it is the computer's turn, the game is not over and no question is open, ask the bot once (also right after creation, so a restored game resumes). Opening a question cancels; closing it asks again. The human may act only on their own turn; `flip` and `resign` work any time; `resign` names the human; `offerDraw` does nothing. Orientation base is the human colour.
- Undo: cancel thinking; `game.undo()`; unless the removed result was a resignation, keep undoing until it is the human's turn. `canUndo` is true if the human has made a move, or the game ended by resignation.
- Hint: only on the human turn, one at a time; shows the squares until any move or undo; the answer is never played. A move made while waiting cancels it.
- A rejected `think` sets `botFailed` and does not ask again until `retry()` or undo.

- [ ] **Step 1: Write the failing tests**

```js
const fakeBot = () => { const calls = []; return { calls, cancelled: 0,
  think: (save, level) => new Promise((resolve, reject) => calls.push({ save, level, resolve, reject })),
  cancel() { this.cancelled += 1; } }; };
const vs = (human = 'w') => { const bot = fakeBot();
  const c = createPlayController({ game: new Game(), mode: { type: 'computer', level: 'easy', human }, bot });
  return { c, bot }; };
const tick = () => new Promise(resolve => setImmediate(resolve));
const reply = async (call, from, to) => { call.resolve({ type: 'move', move: { from, to } }); await tick(); };
const sq = squareIndex;
const tapMove = (c, m) => { c.tap(sq(m.slice(0, 2))); c.tap(sq(m.slice(2))); };

test('the computer replies, and you cannot act on its turn', async () => {
  const { c, bot } = vs(); assert.equal(bot.calls.length, 0);
  tapMove(c, 'e2e4');
  assert.deepEqual([bot.calls.length, bot.calls[0].level, bot.calls[0].save.moves], [1, 'easy', ['e2e4']]);
  assert.equal(c.view().thinking, true);
  c.tap(sq('e7')); c.hint(); c.claim(); c.offerDraw();
  assert.deepEqual([c.view().selected, c.view().pending, c.canDrag(sq('d2')), bot.calls.length], [null, null, false, 1]);
  await reply(bot.calls[0], 'e7', 'e5');
  assert.deepEqual([c.game.history().length, c.view().thinking], [2, false]);
});
test('the computer starts when you play Black', async () => {
  const { c, bot } = vs('b');
  assert.deepEqual([bot.calls.length, c.view().orientation, c.view().canUndo], [1, 'b', false]);
  await reply(bot.calls[0], 'e2', 'e4');
  assert.equal(c.view().canUndo, false);
  c.undo(); assert.equal(c.game.history().length, 1);
  tapMove(c, 'e7e5'); assert.equal(c.view().canUndo, true);
});
test('undo takes back your move and the reply', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4'); await reply(bot.calls[0], 'e7', 'e5');
  c.undo(); assert.deepEqual([c.game.history().length, bot.calls.length], [0, 1]);
});
test('late answers are ignored after undo or leaving', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4'); c.undo();
  assert.ok(bot.cancelled > 0);
  await reply(bot.calls[0], 'e7', 'e5');
  assert.equal(c.game.history().length, 0);
  tapMove(c, 'e2e4'); c.destroy(); await reply(bot.calls[1], 'e7', 'e5');
  assert.equal(c.game.history().length, 1);
});
test('resigning while it thinks, then undo', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4');
  c.resign(); assert.deepEqual(c.view().pending, { type: 'resign', color: 'w' });
  await reply(bot.calls[0], 'e7', 'e5'); assert.equal(c.game.history().length, 1);
  c.answer(false); assert.equal(bot.calls.length, 2);
  c.resign(); c.answer(true);
  assert.deepEqual([c.view().status.result, c.view().thinking], ['b', false]);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, bot.calls.length], [false, 1, 3]);
});
test('resigning as Black before your first move, then undo', async () => {
  const { c, bot } = vs('b'); await reply(bot.calls[0], 'e2', 'e4');
  c.resign(); c.answer(true);
  assert.equal(c.view().canUndo, true);
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, c.view().turn], [false, 1, 'b']);
  assert.equal(c.view().canUndo, false);
});
test('undo after the computer claims a draw returns to your turn', async () => {
  const { c, bot } = vs();
  for (const [mine, from, to] of [['g1f3', 'g8', 'f6'], ['f3g1', 'f6', 'g8'], ['g1f3', 'g8', 'f6']]) {
    tapMove(c, mine); await reply(bot.calls.at(-1), from, to);
  }
  tapMove(c, 'f3g1');
  bot.calls.at(-1).resolve({ type: 'claim', move: { from: 'f6', to: 'g8' } }); await tick();
  assert.equal(c.view().status.reason, 'threefold');
  c.undo();
  assert.deepEqual([c.view().status.over, c.game.history().length, c.view().turn], [false, 6, 'w']);
});
test('hint shows a move without playing it', async () => {
  const { c, bot } = vs(); c.hint(); c.hint();
  assert.deepEqual([bot.calls.length, bot.calls[0].level, c.view().hinting], [1, 'hint', true]);
  await reply(bot.calls[0], 'e2', 'e4');
  assert.deepEqual([c.view().hint, c.game.history().length], [{ from: sq('e2'), to: sq('e4') }, 0]);
  tapMove(c, 'd2d4'); assert.equal(c.view().hint, null);
});
test('moving cancels a waiting hint', async () => {
  const { c, bot } = vs(); c.hint(); tapMove(c, 'd2d4');
  assert.ok(bot.cancelled > 0);
  await reply(bot.calls[0], 'e2', 'e4');
  assert.deepEqual([c.view().hint, c.game.history().length], [null, 1]);
});
test('a failure is reported and can be retried', async () => {
  const { c, bot } = vs(); tapMove(c, 'e2e4');
  bot.calls[0].reject(new Error('x')); await tick();
  assert.deepEqual([c.view().botFailed, c.view().thinking, bot.calls.length], [true, false, 1]);
  c.retry(); assert.deepEqual([c.view().botFailed, bot.calls.length], [false, 2]);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests FAIL, stage 2 controller tests PASS.
- [ ] **Step 3: Implement.** Give each request a number and drop answers whose number is no longer current.
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(play): playing against the computer`

---

### Task 5: Setup choices and saving

**Files:**
- Create: `src/screens/play/setup-model.js`
- Modify: `src/shared/storage.js`, `src/screens/play/setup.js`, `content/play.js`, `styles/base.css`
- Test: `tests/play/setup.test.js`

**Interfaces:**
- Produces:
  - `resolveColour(choice: 'w' | 'b' | 'random', random = Math.random): 'w' | 'b'`
  - `saveGame` and `loadGame` carry `mode`; a missing or invalid mode loads as `{ type: 'friend' }`.
  - `store.saveChoice({ opponent, level, colour })`, `store.loadChoice()` with defaults `{ opponent: 'friend', level: 'easy', colour: 'w' }`, key `freechess.choice`.
- Setup page: **Friend, same device** and **Computer** are both selectable. Computer shows level (Easy, Medium, Hard) and colour (White, Black, Random); friend shows the board-turning checkbox. Radio inputs, at least 44px high. Choices are remembered. `context.session` includes `mode`.

- [ ] **Step 1: Write the failing tests** (`fake()` as in `storage.test.js`)

```js
test('colour choice', () => {
  assert.equal(resolveColour('w'), 'w');
  assert.equal(resolveColour('b'), 'b');
  assert.equal(resolveColour('random', () => 0.1), 'w');
  assert.equal(resolveColour('random', () => 0.9), 'b');
});
test('the opponent is saved with the game', () => {
  const store = createStore(fake());
  const game = new Game(); run(game, 'e2e4');
  const mode = { type: 'computer', level: 'hard', human: 'w' };
  store.saveGame({ id: 'a', game, mode });
  assert.deepEqual(store.loadGame().mode, mode);
  for (const bad of [undefined, { type: 'computer', level: 'god', human: 'w' }, { type: 'computer', level: 'easy', human: 'x' }, 'computer']) {
    store.saveGame({ id: 'a', game, mode: bad });
    assert.deepEqual(store.loadGame().mode, { type: 'friend' });
  }
});
test('choices are remembered and checked', () => {
  const backend = fake(); const store = createStore(backend);
  const standard = { opponent: 'friend', level: 'easy', colour: 'w' };
  assert.deepEqual(store.loadChoice(), standard);
  store.saveChoice({ opponent: 'computer', level: 'medium', colour: 'random' });
  assert.deepEqual(store.loadChoice(), { opponent: 'computer', level: 'medium', colour: 'random' });
  for (const text of ['{', 'null', '{"level":"god","colour":7}']) {
    backend.data.set('freechess.choice', text);
    assert.deepEqual(store.loadChoice(), standard, text);
  }
  assert.deepEqual(createStore(null).loadChoice(), standard);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Commit** `feat(play): choose level and colour`

---

### Task 6: Game page

**Files:**
- Modify: `src/screens/play/game-screen.js`, `src/board/2d/board.js`, `styles/board.css`, `styles/play.css`, `content/play.js`, `content/home.js`, `README.md`, `tests/architecture.test.js`

**Interfaces:**
- Consumes: every earlier task. `setHighlights` also takes `hint: { from, to } | null`.
- Computer game page: a line `You play White · Easy`; status adds `Computer is thinking…`; **Hint** button; no Offer draw; resign question `Do you want to resign?`; end text begins `You win.`, `The computer wins.` or the draw text; failure shows `The computer could not move.` with **Try again**. The screen makes one bot client, passes it to each controller and destroys it on cleanup. **Play again** keeps level and colour choice.
- Home Play card text: `Play the computer or a friend.`

- [ ] **Step 1: Write the failing test**

```js
test('the bot stays separate', () => {
  for (const [file, text] of files('src/bot')) {
    for (const from of imports(text))
      if (from.includes('engine/')) assert.match(from, /engine\/index\.js$/, file);
    for (const from of imports(text)) assert.doesNotMatch(from, /screens|board|shared|content/, file);
    if (!/(worker|client)\.js$/.test(file)) assert.doesNotMatch(text, /\b(document|window|localStorage)\b/, file);
  }
  assert.match(readFileSync('src/screens/play/game-screen.js', 'utf8'), /createBotClient/);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `npm test`.** Expected: all PASS.
- [ ] **Step 5: Check in the browser** at 1366x768 and 375x812, no console errors:
  1. Play each level as White for several moves; the computer replies.
  2. Play as Black: the computer moves first and the board faces you.
  3. While Hard thinks, buttons still respond; Undo stops it and nothing arrives later.
  4. Hint marks two squares; moving clears them.
  5. Reload on the computer's turn: it moves.
  6. Leave to Home while it thinks, wait 5 seconds, continue: the game is intact.
  7. A friend game still works.
  8. Measure how deep Hard searches in 2 seconds from a middle-game position, and report it.
- [ ] **Step 6: Commit** `feat(play): computer game page`

---

### Task 7: Put stage 3 online (only after the owner says yes)

- [ ] **Step 1:** Update `STAGES.md` (row for `stage-3`, undo command `git revert -m 1 stage-3`).
- [ ] **Step 2:** `git switch main`, `git merge --no-ff stage-3-computer -m "Stage 3: computer player"`, `npm test` all PASS.
- [ ] **Step 3:** Check the undo on a temporary worktree: `git revert --no-edit -m 1 HEAD` applies cleanly and tests pass. If `STAGES.md` or `README.md` edits would conflict, make them inside the stage branch before merging.
- [ ] **Step 4:** Tag `stage-3`, check every commit uses the GitHub noreply address, push `main` and the tag, create the release.
- [ ] **Step 5:** Wait for GitHub Pages, then play a computer game on the live site with no console errors.
