// Everything under #/learn: the address decides which page opens.
import sections from '../../../content/learn/index.js';
import { findTopic } from '../../learn/catalog.js';
import { learnPage } from './library-model.js';
import { libraryScreen } from './library.js';

export function learnScreen(root, context) {
  const target = learnPage(context.param, sections, findTopic);
  return libraryScreen(root, context, target.section ?? null);
}
