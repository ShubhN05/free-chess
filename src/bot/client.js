// How the page asks the computer player for a move.
import { Game } from '../engine/index.js';
import { chooseMove } from './choose.js';

const defaultWorker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
// Without a background worker the page does the thinking itself.
const onPage = async (save, level) => chooseMove(Game.fromJSON(save), level);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function createBotClient({
  createWorker = defaultWorker, fallback = onPage, pause = sleep, minDelay = 500,
} = {}) {
  let worker = null;
  let broken = false; // workers do not work here
  let current = null; // the only request that may still be answered
  let lastId = 0;
  let destroyed = false;

  function dropWorker() {
    worker?.terminate();
    worker = null;
  }

  async function deliver(request, settle, value) {
    if (request.level !== 'hint') {
      // A reply that appears instantly is hard to follow.
      const wait = minDelay - (performance.now() - request.started);
      if (wait > 0) await pause(wait);
    }
    if (current !== request) return;
    current = null;
    settle(value);
  }

  async function useFallback(request) {
    broken = true;
    dropWorker();
    await sleep(0); // let the screen redraw, and allow a cancel
    if (current !== request) return;
    try {
      await deliver(request, request.resolve, await fallback(request.save, request.level));
    } catch (error) {
      await deliver(request, request.reject, error);
    }
  }

  function startWorker() {
    worker = createWorker();
    worker.onmessage = ({ data }) => {
      if (!current || data.id !== current.id) return;
      if (data.error) useFallback(current);
      else deliver(current, current.resolve, data.answer);
    };
    worker.onerror = event => {
      event?.preventDefault?.();
      if (current) useFallback(current);
      else {
        broken = true;
        dropWorker();
      }
    };
  }

  function cancel() {
    if (!current) return;
    current = null;
    dropWorker(); // the only way to stop a worker in the middle of thinking
  }

  return {
    // Resolves with the answer for the newest request only.
    think(save, level) {
      if (destroyed) return new Promise(() => {});
      cancel();
      return new Promise((resolve, reject) => {
        lastId += 1;
        current = { id: lastId, save, level, resolve, reject, started: performance.now() };
        if (broken) {
          useFallback(current);
          return;
        }
        try {
          if (!worker) startWorker();
          worker.postMessage({ id: lastId, save, level });
        } catch {
          useFallback(current);
        }
      });
    },
    cancel,
    destroy() {
      destroyed = true;
      current = null;
      dropWorker();
    },
  };
}
