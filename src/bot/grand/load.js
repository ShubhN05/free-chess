// Fetches the network when Grand Master is first played: it is a large file that
// the other levels have no use for.
import { createJudge } from './judge.js';
import { readNet } from './network.js';

let judge = null;
let loading = null;

export const grandReady = () => judge !== null;

// The judge. The network must have been fetched.
export function grandJudge() {
  if (!judge) throw new Error('The network has not been fetched yet');
  return judge;
}

export function loadGrand(importer = () => import('./net.js')) {
  loading ??= importer().then(
    ({ NET }) => { judge = createJudge(readNet(NET)); },
    (error) => {
      loading = null; // another try may succeed
      throw error;
    },
  );
  return loading;
}
