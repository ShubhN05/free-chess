// Everything under #/learn: the address decides which page opens.
import sections from '../../../content/learn/index.js';
import { findTopic, findStudy } from '../../learn/catalog.js';
import { learnPage } from './library-model.js';
import { libraryScreen } from './library.js';
import { lessonScreen } from './lesson-screen.js';
import { reviewScreen } from './review-screen.js';
import { studyScreen } from './study-screen.js';

export function learnScreen(root, context) {
  const target = learnPage(context.param, sections, findTopic, findStudy);
  if (target.page === 'lesson') return lessonScreen(root, context, target.id);
  if (target.page === 'study') return studyScreen(root, context, target.id);
  if (target.page === 'review') return reviewScreen(root, context);
  return libraryScreen(root, context, target.section);
}
