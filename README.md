# Free Chess

A free website to learn and play chess on a phone or PC. No payment, no login.

## Where we are

Stage 1 of 5 is built: the **chess rules**. There is no playable screen yet.

| Stage | Part | State |
|---|---|---|
| 1 | Chess rules and tests | Built |
| 2 | 2D board and friend game | Not started |
| 3 | Computer player | Not started |
| 4 | Learn, Rules, Rankings | Not started |
| 5 | 3D board, themes, home page | Preview only (`design/`) |

## Check the rules

Needs [Node.js](https://nodejs.org) 22 or newer. No packages to install.

```
npm test
```

## Folders

| Folder | What is inside |
|---|---|
| `src/engine/` | Chess rules only. Other code imports `src/engine/index.js` |
| `tests/` | Automatic tests |
| `design/` | Look previews |
| `docs/` | Design document and building plans |

## Rules followed

The standard [FIDE Laws of Chess](https://handbook.fide.com/chapter/E012023).
One limit: some very rare dead positions are not detected at once; those games
end by the five-times repetition or 75-move rule.

## Licence

MIT. See `LICENSE`.
