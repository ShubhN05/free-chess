# Free Chess

**Play now: https://shubhn05.github.io/free-chess/**  ·  [Stages and going back](STAGES.md)

A free website to learn and play chess on a phone or PC. No payment, no login.

## Where we are

Stage 3 of 5 is built: **play the computer (Easy, Medium, Hard) or a friend**.

| Stage | Part | State |
|---|---|---|
| 1 | Chess rules and tests | Built |
| 2 | 2D board and friend game | Built |
| 3 | Computer player | Built |
| 4 | Learn, Rules, Rankings | Not started |
| 5 | 3D board, themes, premium home page | Preview only (`design/`) |

## Play and test on this computer

Needs [Node.js](https://nodejs.org) 22 or newer. No packages to install.

```
npm start      then open http://localhost:8024
npm test       checks the rules and the parts
```

## Folders

| Folder | What is inside |
|---|---|
| `src/engine/` | Chess rules only. Other code imports `src/engine/index.js` |
| `src/bot/` | The computer player; it asks the engine which moves are legal |
| `src/board/` | Drawing the board and following taps and drags |
| `src/screens/` | The pages |
| `src/shared/` | Saving, moving between pages, question boxes |
| `themes/` | Board colours, piece drawings and piece colours |
| `content/` | All visible text |
| `styles/` | Page appearance |
| `tools/` | Local test server |
| `tests/` | Automatic tests |
| `design/` | Look previews |
| `docs/` | Design document and building plans |

## Rules followed

The standard [FIDE Laws of Chess](https://handbook.fide.com/chapter/E012023).
One limit: some very rare dead positions are not detected at once; those games
end by the five-times repetition or 75-move rule.

## Licence

MIT. See `LICENSE`.
