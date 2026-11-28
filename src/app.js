// Starts the site.
import { createStore } from './shared/storage.js';
import { createRouter } from './shared/router.js';
import { createProgress } from './learn/progress.js';
import { homeScreen } from './screens/home/home.js';
import { setupScreen } from './screens/play/setup.js';
import { gameScreen } from './screens/play/game-screen.js';
import { learnScreen } from './screens/learn/learn-screen.js';
import { themesScreen } from './screens/themes/themes-screen.js';

// Reading localStorage itself throws in some privacy modes.
let backend = null;
try { backend = window.localStorage; } catch { /* play without saving */ }

const store = createStore(backend);
const context = { store, progress: createProgress(store), session: null };

createRouter(document.getElementById('app'), {
  home: homeScreen,
  play: setupScreen,
  game: gameScreen,
  learn: learnScreen,
  themes: themesScreen,
}, context);
