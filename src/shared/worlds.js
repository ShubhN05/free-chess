// Fetching a world: its description and then every picture it needs.
import { loadTheme, worldPath, worldFiles } from '../../themes/index.js';

function fetchPicture(path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = reject;
    image.src = path;
  });
}

// The world ready to show, or null for the classic board: when classic is
// chosen, or something is missing, or it takes longer than `patience`.
export async function loadWorld(id, { importer, picture = fetchPicture, patience = 20000 } = {}) {
  const world = await loadTheme('worlds', id, importer);
  if (!world) return null;
  const wanted = worldFiles(world).filter(file => file !== world.preview)
    .map(file => picture(worldPath(world, file)));
  let timer;
  const late = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('too slow')), patience);
  });
  try {
    await Promise.race([Promise.all(wanted), late]);
    return world;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
