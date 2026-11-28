// The same board as the flat one, shown as a scene.
import { createBoard } from '../2d/board.js';
import { createSceneView } from './scene-view.js';

export const createSceneBoard = (container, handlers) => (
  createBoard(container, handlers, createSceneView)
);
