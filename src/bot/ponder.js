// Thinking on the other player's time. It works in short turns, so that a new
// question is never kept waiting, and gives up after a while to save battery.
export function createPonderer({ step, wait = fn => setTimeout(fn, 0), longest = 20000 }) {
  let current = 0; // the only run that may go on

  return {
    // `step(game, ms)` thinks for that long and says whether to carry on.
    start(game) {
      current += 1;
      const mine = current;
      let spent = 0;
      let slice = 60;
      const turn = () => {
        if (mine !== current) return;
        let more = false;
        try { more = step(game, slice); } catch { /* the real turn will say what is wrong */ }
        if (!more) return;
        spent += slice;
        slice = Math.min(250, slice * 2);
        if (spent < longest) wait(turn);
      };
      wait(turn);
    },
    stop() { current += 1; },
  };
}
