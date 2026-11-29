// The positions a game has been in, as pairs of numbers for the search. Working
// one out takes a moment, so each is remembered.
export function createEarlier(workOut, most = 4000) {
  const known = new Map();
  return (keys) => {
    const found = new Map();
    for (const key of keys) {
      let pair = known.get(key);
      if (!pair) {
        if (known.size >= most) known.clear();
        pair = workOut(key);
        known.set(key, pair);
      }
      found.set(pair[0], pair[1]);
    }
    return found;
  };
}
