// Saving on this device only. Storage may be blocked or damaged, so nothing here throws.
import { Game } from '../engine/index.js';

const GAME_KEY = 'freechess.game';
const SETTINGS_KEY = 'freechess.settings';

// `backend` works like localStorage, or is null when there is none.
export function createStore(backend) {
  function clearGame() {
    try { backend.removeItem(GAME_KEY); } catch { /* nothing to clear */ }
  }

  return {
    clearGame,

    saveGame({ game, autoFlip = false, flipped = false }) {
      if (game.status().over || game.history().length === 0) {
        clearGame();
        return false;
      }
      try {
        backend.setItem(GAME_KEY, JSON.stringify({ game: game.toJSON(), autoFlip, flipped }));
        return true;
      } catch {
        return false;
      }
    },

    loadGame() {
      let saved = null;
      try { saved = backend.getItem(GAME_KEY); } catch { return null; }
      if (saved === null) return null;
      try {
        const data = JSON.parse(saved);
        const game = Game.fromJSON(data.game);
        if (game.status().over) throw new Error('a finished game is not resumed');
        return { game, autoFlip: data.autoFlip === true, flipped: data.flipped === true };
      } catch {
        clearGame();
        return null;
      }
    },

    loadSettings() {
      try {
        return { autoFlip: JSON.parse(backend.getItem(SETTINGS_KEY))?.autoFlip === true };
      } catch {
        return { autoFlip: false };
      }
    },

    saveSettings({ autoFlip }) {
      try {
        backend.setItem(SETTINGS_KEY, JSON.stringify({ autoFlip }));
      } catch { /* the choice is simply not remembered */ }
    },
  };
}
