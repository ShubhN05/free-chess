// Saving on this device only. Storage may be blocked or damaged, so nothing here throws.
import { Game } from '../engine/index.js';
import { TIME_CHOICES, cleanCustom, cleanClockState } from './time-controls.js';

export const GAME_KEY = 'freechess.game';
const SETTINGS_KEY = 'freechess.settings';

const CHOICE_KEY = 'freechess.choice';
const LEARN_KEY = 'freechess.learn';
const MOTION_KEY = 'freechess.motion';
const WORLD_KEY = 'freechess.world';
const TIME_KEY = 'freechess.time';
const LEVELS = ['easy', 'medium', 'hard', 'master', 'grand'];

// Saved data may have been edited, so only known values are accepted.
const oneOf = (value, allowed) => (allowed.includes(value) ? value : allowed[0]);

function cleanMode(mode) {
  const known = mode?.type === 'computer'
    && LEVELS.includes(mode.level) && ['w', 'b'].includes(mode.human);
  return known
    ? { type: 'computer', level: mode.level, human: mode.human }
    : { type: 'friend' };
}

// Tells one game from another when the site is open twice.
export const newGameId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// `backend` works like localStorage, or is null when there is none.
export function createStore(backend) {
  function clearGame() {
    try { backend.removeItem(GAME_KEY); } catch { /* nothing to clear */ }
  }

  function savedId() {
    try { return JSON.parse(backend.getItem(GAME_KEY))?.id ?? ''; } catch { return null; }
  }

  return {
    clearGame,

    saveGame({
      id = '', game, autoFlip = false, flipped = false, mode, clock = null,
    }) {
      if (game.status().over || game.history().length === 0) {
        // Another tab may have saved a different game: leave that one alone.
        if (savedId() === id) clearGame();
        return false;
      }
      try {
        backend.setItem(GAME_KEY, JSON.stringify({
          id, game: game.toJSON(), autoFlip, flipped, mode: cleanMode(mode), clock: cleanClockState(clock),
        }));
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
        const id = typeof data.id === 'string' ? data.id : '';
        return {
          id,
          game,
          autoFlip: data.autoFlip === true,
          flipped: data.flipped === true,
          mode: cleanMode(data.mode),
          clock: cleanClockState(data.clock),
        };
      } catch {
        clearGame();
        return null;
      }
    },

    // Writes only the time, and only for the game that is saved now.
    saveClock(id, clock) {
      try {
        const data = JSON.parse(backend.getItem(GAME_KEY));
        if (!data || data.id !== id) return;
        backend.setItem(GAME_KEY, JSON.stringify({ ...data, clock: cleanClockState(clock) }));
      } catch { /* the time is simply not kept */ }
    },

    // The clock picked last time, with the custom numbers.
    loadTime() {
      let saved = null;
      try { saved = JSON.parse(backend.getItem(TIME_KEY)); } catch { /* use the standard */ }
      return { choice: oneOf(saved?.choice, TIME_CHOICES), ...cleanCustom(saved) };
    },

    saveTime({ choice, minutes, increment }) {
      try {
        backend.setItem(TIME_KEY, JSON.stringify({ choice, minutes, increment }));
      } catch { /* the choice is simply not remembered */ }
    },

    // Piece animation. Until the player chooses, the device setting decides.
    loadMotion(prefersLess) {
      let saved = null;
      try { saved = backend.getItem(MOTION_KEY); } catch { /* use the device setting */ }
      if (saved === 'on') return true;
      if (saved === 'off') return false;
      return !prefersLess;
    },

    saveMotion(on) {
      try {
        backend.setItem(MOTION_KEY, on ? 'on' : 'off');
      } catch { /* the choice is simply not remembered */ }
    },

    // The chosen board: 'classic' or the name of a world. The list of worlds
    // is checked by the code that loads one.
    loadWorld() {
      try {
        const saved = backend.getItem(WORLD_KEY);
        return typeof saved === 'string' ? saved : 'classic';
      } catch {
        return 'classic';
      }
    },

    saveWorld(id) {
      try {
        backend.setItem(WORLD_KEY, id);
      } catch { /* the choice is simply not remembered */ }
    },

    // Learn progress; its meaning is checked by the code that reads it.
    loadLearn() {
      try {
        const data = JSON.parse(backend.getItem(LEARN_KEY));
        return typeof data === 'object' ? data : null;
      } catch {
        return null;
      }
    },

    saveLearn(data) {
      try {
        backend.setItem(LEARN_KEY, JSON.stringify(data));
        return true;
      } catch {
        return false;
      }
    },

    // The opponent, level and colour picked last time.
    loadChoice() {
      let saved = null;
      try { saved = JSON.parse(backend.getItem(CHOICE_KEY)); } catch { /* use the standard */ }
      return {
        opponent: oneOf(saved?.opponent, ['friend', 'computer']),
        level: oneOf(saved?.level, LEVELS),
        colour: oneOf(saved?.colour, ['w', 'b', 'random']),
      };
    },

    saveChoice({ opponent, level, colour }) {
      try {
        backend.setItem(CHOICE_KEY, JSON.stringify({ opponent, level, colour }));
      } catch { /* the choice is simply not remembered */ }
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
