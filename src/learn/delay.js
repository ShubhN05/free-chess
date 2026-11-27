// One waiting step at a time, so that leaving a page cancels it.
export const timer = (run, ms) => {
  const id = setTimeout(run, ms);
  return () => clearTimeout(id);
};

// `schedule(run, ms)` returns a function that cancels.
export function createDelay(schedule = timer) {
  let cancel = null;
  function stop() {
    cancel?.();
    cancel = null;
  }
  return {
    stop,
    waiting: () => cancel !== null,
    later(ms, run) {
      stop();
      cancel = schedule(() => {
        cancel = null;
        run();
      }, ms);
    },
  };
}
