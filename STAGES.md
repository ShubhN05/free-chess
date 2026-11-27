# Stages and going back

Every finished stage has a **tag**: a name that marks exactly how the project
looked at that point. From stage 2 on, each stage is added as one merge, so a
whole stage can be undone in one step without erasing history.

| Tag | What it contains |
|---|---|
| `stage-1` | Chess rules and tests |
| `stage-2` | Stage 1, plus the board and friend game |
| `stage-3` | Stage 2, plus the computer player (Easy, Medium, Hard) |

## Look at an old stage

This changes nothing online.

```
git checkout stage-1
git checkout main
```

## Undo a stage on the live website

This keeps the history. Undo the newest stage first. The newest is `stage-3`:

```
git revert -m 1 stage-3
npm test
git push
```

To bring that stage back later, undo the undo (run this while the undo is still
the newest change):

```
git revert HEAD
npm test
git push
```

Stage 1 is the base of the project, so there is nothing before it to return to.
