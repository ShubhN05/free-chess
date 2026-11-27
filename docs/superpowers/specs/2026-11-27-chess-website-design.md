# Free Chess website: design document

Date: 2026-11-27
Status: **approved on 2026-11-27** (updated after the Gemini review and a check against the [FIDE Laws of Chess](https://handbook.fide.com/chapter/E012023), applied from 2023)

Lines marked **(my call)** are choices I made that we did not discuss. Change any of them.

## 1. What and why

Many apps charge money to teach chess. We are making a **free website** where anyone clicks a link and can learn and play chess in a phone or PC browser, with no payment and no login.

It lives in a GitHub repo and is published with GitHub Pages, like your games.

## 2. Goals

1. A beginner can go from "I don't know chess" to playing a full game.
2. Play against the computer, or against a friend on the same device.
3. All standard chess rules, exactly as people play them.
4. An attractive, premium look with a 3D chessboard.
5. Players choose the board and pieces they like.
6. Architecture style code: each part in its own folder, so a fault or change in one part (for example a theme) does not force changes to the whole code.

### Not in version one

- Online play between two devices.
- Accounts, payments, adverts.
- Chess clocks, game analysis, saving or sharing game records **(my call)**.
- Hindi or other languages **(my call)**. Text is kept in `content/`, apart from the code, so a language can be added later.

### This would count as failure

- One big file or tightly tangled code.
- A plain, dull look.
- Hard words that a beginner cannot follow.
- Not usable on a phone.
- Any wrong chess rule.

## 3. Approaches considered

### How to build it

| Way | Good | Bad | Result |
|---|---|---|---|
| 1. All our own code: HTML, CSS, JavaScript | Full control, no installs, lessons can use unusual boards | More to write and test; computer is not expert level | **Chosen** |
| 2. Ready-made rules and computer (chess.js, Stockfish) | Proven, very strong computer | Less control, larger download, licence conditions | Not chosen |
| 3. A framework such as React with a build step | Helps large complex apps | More setup, harder to open and change | Not chosen |

You chose to have our own code for all chess rules and the computer player.

The one outside part is **Three.js**, a free library that only draws 3D pictures. A copy is kept inside the repo (`lib/`), so the site does not depend on another website **(my call)**.

### How it looks

A simple flat layout was shown first and rejected as not attractive. The premium dark and gold design with a moving 3D board was shown next, and you asked for the plan. Reference: `design/home-preview.html`.

## 4. What the visitor sees

### Home

As in the preview: top menu, headline, "Play now" and "Start learning" buttons, 3D board playing opening moves, theme choices, and five cards: **Play, Learn the moves, Rules, Rankings, Themes**. Phone shows one column with the board first. Every screen has a clear way back home.

### Play

**Setup:** choose Computer or Friend.

- Computer: level Easy, Medium or Hard; colour White, Black or Random.
- Friend: same device; option to turn the board after each move **(my call)**.

**Game screen:** the board, whose turn it is, captured pieces, move list. Tap a piece to see where it can go, then tap a square; dragging also works. Tapping a piece never forces you to move it. The last move and a king in check are highlighted.

**Promotion:** the site asks which piece you want. The move counts only after you choose. If you cancel or tap outside, the pawn goes back and your turn is not used.

| Button | What it does |
|---|---|
| Undo | Friend game: takes back one move. Computer game: takes back your move and the reply. After a resignation or a draw by agreement or claim, Undo first removes only that result. A claim made with a move is undone together with that move **(my call)** |
| Hint | Shows a good move (computer games only) **(my call)** |
| Flip | Turns the board |
| 2D / 3D | Changes the view |
| Resign | Asks to confirm. The player whose turn it is loses; in computer games, you lose. It is a draw instead if the opponent cannot possibly checkmate (section 5) |
| Claim draw | Active only when a claim is correct (section 5) |
| Offer draw | Friend game only: the player whose turn it is offers, the other accepts or refuses **(my call)** |
| New game | Asks first if a game is in progress |

**View (my call):** games start in a flat 2D view, which is easier to learn on. 3D is one tap away, and the choice is remembered. If a device cannot show 3D, the site stays in 2D.

**End of game:** says who won or why it is a draw, with "Play again" and "Home".

An unfinished game is kept, and the Play screen offers **Continue game**.

On phone the board fills the width. On PC the board is on the left, moves and buttons on the right.

### Learn the moves

- One lesson for each of the six pieces: short explanation, dots showing where it can go, then **Try it**: move the piece to collect stars. The pawn lesson includes capturing.
- Lessons for castling, en passant and promotion.
- Lessons for check and checkmate, ending with a few "mate in one move" puzzles **(my call)**.
- Finished lessons get a tick, remembered on the device.

### Rules

Plain-language pages with small board pictures: goal, setting up the board, taking turns, check, checkmate, stalemate, special moves, draws, and basic manners. The "touch-move" rule (if you touch a piece, you must move it) is explained as a rule for playing on a real board. It does not apply on this website.

### Rankings

- **Board:** ranks (rows 1 to 8), files (columns a to h), square names.
- **Piece values:** pawn 1, knight 3, bishop 3, rook 5, queen 9; the king is never given up.
- **Player ratings:** what a rating is and how it goes up and down.
- **Titles:** FIDE titles, including women's titles, and what is needed for each. Check against FIDE's own rules when writing.

### Themes

Three separate choices, with a live preview and remembered on the device:

| Choice | Version one |
|---|---|
| Board | Walnut, Emerald, Marble, Midnight |
| Piece style (shape) | Classic, Simple **(my call)** |
| Piece colour | Ivory and ebony, Gold and silver, Ruby and pearl, Neon |

All piece pictures and shapes are our own, not copied. Every choice works in both 2D and 3D, and in any combination. The two players' pieces must stay easy to tell apart on every board.

## 5. Chess rules

Follow the standard FIDE Laws of Chess:

- All piece moves, castling, en passant, promotion.
- No move may leave your own king in check. This includes en passant, which removes two pawns from a row at once and can uncover an attack on your king.
- Checkmate wins. Stalemate is a draw.

### Dead position: automatic draw

FIDE says the game is drawn when neither player could checkmate by any series of legal moves. The site detects:

- King against king.
- King and one bishop or knight against king.
- Only kings and bishops left, with every bishop on the same square colour (however many there are).
- Blocked pawns, only when all of these are true: just kings and pawns remain, no pawn can ever move or capture, and neither king can ever reach an enemy pawn to capture it.

Rarer dead positions are not detected at once; they end through the five-times or 75-move rule **(my call)**. The site must never call a draw while a checkmate is still possible.

### What "same position" means

Two positions are the same only if all of these match:

- The same player has the turn.
- The same kinds of pieces, of the same colour, are on the same squares.
- Castling rights are the same (a king or rook that moved and came back has changed them).
- En passant is the same: a position where an en passant capture was really possible differs from one where it is not. "Really possible" means a legal capture: a pawn is in place to make it, and making it would not leave its own king in check. Otherwise it does not count.

The repeats do not need to come one after another.

### Draw by claim

A player may claim a draw on their own turn for **three-times repetition** or **50 moves by each side without a capture or pawn move**, in either way:

1. **Now:** the position on the board already qualifies. Press **Claim draw**.
2. **With the next move:** one of your moves would make it qualify. Press **Claim draw**, choose that move from the highlighted ones, and confirm. The game ends as a draw.

### Automatic draws

- The same position five times.
- 75 moves by each side without a capture or pawn move. If the last of those moves gives checkmate, **checkmate wins**.

### Resigning

The player who resigns loses. It is a draw instead if the opponent could not checkmate by any series of legal moves, for example when they have only a king.

## 6. Computer player

| Level | Behaviour |
|---|---|
| Easy | Looks very little ahead and often makes mistakes, so a beginner can win |
| Medium | Looks a few moves ahead and takes free pieces |
| Hard | Searches as deep as it can in about two seconds |

It never makes an illegal move, and the screen keeps working while it thinks. It will suit beginners and casual players; we do not promise expert strength.

**Draws and the computer:**

- Medium and Hard count a repeated position as a draw while thinking. So when winning they avoid repeating, and when losing they may aim for it. They treat the 50-move and 75-move limits the same way.
- At any level, the computer claims a draw if it judges itself ahead by no more than 1.5 pawns, level, or behind **(my call)**. This number is a setting that is easy to change.

## 7. Architecture

```
chess/
├── index.html
├── src/
│   ├── engine/     chess rules only, no screen code
│   ├── bot/        computer player, uses engine only
│   ├── board/
│   │   ├── 2d/     flat board
│   │   └── 3d/     3D board
│   ├── screens/    home/ play/ learn/ rules/ rankings/ themes/
│   └── shared/     saving choices, moving between screens, buttons
├── themes/
│   ├── boards/     one folder per board
│   ├── styles/     one folder per piece shape set
│   └── colours/    one folder per piece colour
├── content/        lesson, rule and ranking text
├── styles/         page appearance
├── lib/            Three.js copy
├── tests/
├── design/         previews
└── docs/
```

Rules that keep the parts separate:

1. `engine/` knows nothing about the screen or themes.
2. `bot/` asks the engine what is legal. It never has its own copy of the rules.
3. The 2D and 3D boards accept the same instructions (show position, highlight squares, report a tapped square, apply theme, flip), so screens work with either.
4. A theme folder holds only appearance. A new theme is one new folder and one line in a list.
5. A broken theme falls back to the default theme.
6. Lessons may use boards with only a few pieces, even without kings.

Saved only on the visitor's own device: theme and view choices, lesson ticks, and the unfinished game. Nothing is sent anywhere.

## 8. Testing

- **Rules:** count all move sequences ("perft") from the starting position and from known hard positions, and match the published numbers (from the start: 20, 400, 8,902, 197,281, 4,865,609). The hard positions must include these two, known as "Kiwipete" and "Position 3"; Position 3 checks the en passant trap:
  - `r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -`
  - `8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -`
- Separate tests for each special move and each kind of draw, including: what counts as the same position (also when an en passant capture looks possible but is illegal), claiming with the next move, blocked pawns (both a draw and a not-draw example), resigning against a lone king, and checkmate on the 75th move.
- **Promotion:** cancelling leaves the game unchanged.
- **Computer:** plays many complete games without an illegal move; finds a mate in one at Medium and Hard; does not repeat into a draw when far ahead.
- **Themes and folders:** every listed theme has all its parts.
- **Screens:** checked in the browser at phone and PC sizes. You also try it on a real phone before we call it finished.

## 9. Build order

Each stage can be tried before the next begins.

1. Chess rules and their tests.
2. 2D board and friend game.
3. Computer player.
4. Learn, Rules and Rankings.
5. 3D board, themes and the premium home page.
6. Publish to GitHub and GitHub Pages (only when you say yes).

## 10. Repo

A new public GitHub repo of its own, separate from your Games repo, kept on this computer in `D:\Social_data\chess`.

## 11. Left to the builder

File names, how the code inside each folder is organised, exact spacing and animation, the computer player's search method, and the wording of lessons.

## 12. Name and licence (decided)

1. **Name** of the website: **Free Chess**.
2. **Licence:** MIT, the same as your Games repo. Anyone may reuse the code, even in a paid app.
