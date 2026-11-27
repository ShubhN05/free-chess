# Stages and going back

Every finished stage has a **tag**: a name that marks exactly how the project
looked at that point. From stage 2 on, each stage is added as one merge, so a
whole stage can be undone in one step without erasing history.

| Tag | What it contains |
|---|---|
| `stage-1` | Chess rules and tests |
| `stage-2` | Stage 1, plus the board and friend game |

## Look at an old stage

This changes nothing online.

```
git checkout stage-1
git checkout main
```

## Undo a stage on the live website

This keeps the history. Undo the newest stage first.

```
git revert -m 1 stage-2
npm test
git push
```

Stage 1 is the base of the project, so there is nothing before it to return to.
