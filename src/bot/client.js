// How the page asks the computer player for a move.
import { Game } from '../engine/index.js';
import { chooseMove, ready } from './choose.js';

const defaultWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
// Without a background worker the page does the thinking itself.
const onPage = async (save, level, clock) => {
  const game = Game.fromJSON(save);
  await ready(level, game);
  return chooseMove(game, level, { clock });
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createBotClient({
  createWorker = defaultWorker, fallback = onPage, pause = sleep, minDelay = 500,
  hidden = () => globalThis.document?.visibilityState === 'hidden',
} = {}) {
  // Moves and hints have a worker each, so that stopping a hint does not throw
  // away what the computer has worked out about the game.
  const workers = new Map();
  let broken = false; // workers do not work here
  let current = null; // the only request that may still be answered
  let lastId = 0;
  let destroyed = false;

  const laneOf = level => (level === 'hint' ? 'hint' : 'move');

  function dropWorker(lane) {
    workers.get(lane)?.terminate();
    workers.delete(lane);
  }

  function dropAll() {
    for (const lane of [...workers.keys()]) dropWorker(lane);
  }

  async function deliver(request, settle, value) {
    // Nobody is watching a hidden page, and its timers are slow.
    if (request.level !== 'hint' && !hidden()) {
      // A reply that appears instantly is hard to follow. Short of time, the
      // computer does not wait to be polite.
      const least = request.clock ? Math.min(minDelay, request.clock.left / 80) : minDelay;
      const wait = least - (performance.now() - request.started);
      if (wait > 0) await pause(wait);
    }
    if (current !== request) return;
    current = null;
    settle(value);
  }

  async function useFallback(request) {
    broken = true;
    dropAll();
    await sleep(0); // let the screen redraw, and allow a cancel
    if (current !== request) return;
    try {
      const answer = await fallback(request.save, request.level, request.clock);
      await deliver(request, request.resolve, answer);
    } catch (error) {
      await deliver(request, request.reject, error);
    }
  }

  function startWorker(lane) {
    const worker = createWorker();
    worker.onmessage = ({ data }) => {
      if (!current || data.id !== current.id) return;
      if (data.retry) {
        // This turn fails. A fresh worker fetches the file anew next time.
        dropWorker(lane);
        deliver(current, current.reject, new Error(data.error));
      } else if (data.error) useFallback(current);
      else deliver(current, current.resolve, data.answer);
    };
    worker.onerror = event => {
      event?.preventDefault?.();
      if (current) useFallback(current);
      else {
        broken = true;
        dropAll();
      }
    };
    workers.set(lane, worker);
  }

  function cancel() {
    if (!current) return;
    const lane = laneOf(current.level);
    current = null;
    dropWorker(lane); // the only way to stop a worker in the middle of thinking
  }

  return {
    // Resolves with the answer for the newest request only. `clock` is the
    // computer's own time, { left, increment }, in a timed game.
    think(save, level, clock) {
      if (destroyed) return new Promise(() => {});
      cancel();
      return new Promise((resolve, reject) => {
        lastId += 1;
        current = {
          id: lastId, save, level, clock, resolve, reject, started: performance.now(),
        };
        if (broken) {
          useFallback(current);
          return;
        }
        try {
          const lane = laneOf(level);
          if (!workers.has(lane)) startWorker(lane);
          workers.get(lane).postMessage({
            id: lastId, save, level, clock,
          });
        } catch {
          useFallback(current);
        }
      });
    },
    cancel,
    destroy() {
      destroyed = true;
      current = null;
      dropAll();
    },
  };
}
