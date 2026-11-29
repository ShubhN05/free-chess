// A chess clock. It only counts; the controller decides what an empty clock
// means. `now` gives the time in thousandths of a second.
export function createClock(state, now = () => Date.now()) {
  const { minutes, increment } = state;
  const stored = { w: state.w, b: state.b };
  let running = null;
  let since = 0;

  const left = (colour) => {
    const used = colour === running ? Math.max(0, now() - since) : 0;
    return Math.max(0, stored[colour] - used);
  };

  function stop() {
    if (!running) return;
    stored[running] = left(running);
    running = null;
  }

  function start(colour) {
    stop();
    running = colour;
    since = now();
  }

  return {
    increment: increment * 1000,
    left,
    running: () => running,
    start,
    stop,
    // `colour` has made a move: add its seconds and start the other side.
    press(colour) {
      stop();
      stored[colour] += increment * 1000;
      start(colour === 'w' ? 'b' : 'w');
    },
    // The colour whose time is gone, or null.
    expired: () => ['w', 'b'].find(colour => left(colour) <= 0) ?? null,
    state: () => ({
      minutes, increment, w: Math.round(left('w')), b: Math.round(left('b')),
    }),
    // Takes the times another tab saved.
    adopt(times) {
      stored.w = times.w;
      stored.b = times.b;
      since = now();
    },
  };
}
