// Starts the site.
import { createStore } from './shared/storage.js';
import { createRouter } from './shared/router.js';
import { homeScreen } from './screens/home/home.js';
import { setupScreen } from './screens/play/setup.js';

// Reading localStorage itself throws in some privacy modes.
let backend = null;
try { backend = window.localStorage; } catch { /* play without saving */ }

const context = { store: createStore(backend), session: null };

createRouter(document.getElementById('app'), {
  home: homeScreen,
  play: setupScreen,
  game: (root, { go }) => go('play'), // replaced by the game page in the next task
}, context);
