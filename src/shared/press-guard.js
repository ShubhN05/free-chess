// A new box must not react to the tap that opened it (or the second half of a
// double tap), which on touch screens can land on one of its buttons.
export function createPressGuard({ delay = 350, now = () => performance.now() } = {}) {
  const opened = now();
  return () => now() - opened > delay;
}
