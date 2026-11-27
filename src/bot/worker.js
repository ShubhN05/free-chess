// Runs the computer player in the background, so the page never freezes.
import { Game } from '../engine/index.js';
import { chooseMove } from './choose.js';

self.onmessage = ({ data: { id, save, level } }) => {
  try {
    self.postMessage({ id, answer: chooseMove(Game.fromJSON(save), level) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
