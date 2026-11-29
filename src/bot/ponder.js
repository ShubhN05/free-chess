// Thinking on the other player's time. It works in short turns, so that a new
// question is never kept waiting, and gives up after a while to save battery.
// How to think ahead in a game: null for not at all. With a clock, any wait for a
// turn to end comes off the computer's time, so the turns are short, and there
// are none when little time is left.
export function aheadFor(clock) {
  if (!clock) return { longestSlice: 250 };
  return clock.left >= 15000 ? { longestSlice: 50 } : null;
}

export function createPonderer({ step, wait = fn => setTimeout(fn, 0), longest = 20000 }) {
  let current = 0; // the only run that may go on

  return {
    // `step(game, ms)` thinks for that long and says whether to carry on.
    start(game, { longestSlice = 250 } = {}) {
      current += 1;
      const mine = current;
      let spent = 0;
      let slice = Math.min(60, longestSlice);
      const turn = () => {
        if (mine !== current) return;
        let more = false;
        try { more = step(game, slice); } catch { /* the real turn will say what is wrong */ }
        if (!more) return;
        spent += slice;
        slice = Math.min(longestSlice, slice * 2);
        if (spent < longest) wait(turn);
      };
      wait(turn);
    },
    stop() { current += 1; },
  };
}
